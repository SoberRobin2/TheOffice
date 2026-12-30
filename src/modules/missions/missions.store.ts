import { create } from 'zustand';
import type { AgentLogRecord, MissionRecord } from '../../shared/storage/db';
import {
  AGENT_PROTOCOL_VERSION,
  type AgentProtocolEvent,
} from '../agent-protocol/agent-event.types';
import { agentEventBus } from '../agent-protocol/event-bus.service';
import { useAgentsStore } from '../agents/agents.store';
import { localMissionRunner } from './local-runner.service';
import {
  listMissions,
  listRecentAgentLogs,
  saveAgentLog,
  saveMission,
} from './missions.repository';
import {
  createMissionEntity,
  resetMissionForRetry,
  resolveMissionApproval,
} from './missions.service';
import type { CreateMissionInput } from './missions.types';

const MAX_IN_MEMORY_LOGS = 250;

const BUSY_MISSION_STATUSES = new Set<MissionRecord['status']>([
  'queued',
  'planning',
  'in_progress',
  'waiting_approval',
]);

interface MissionsStoreState {
  missions: MissionRecord[];
  logs: AgentLogRecord[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  createAndLaunchMission: (input: CreateMissionInput) => Promise<MissionRecord>;
  registerExternalMission: (input: CreateMissionInput) => Promise<MissionRecord>;
  approveMission: (missionId: string, feedback?: string) => Promise<MissionRecord>;
  rejectMission: (missionId: string, feedback?: string) => Promise<MissionRecord>;
  retryMission: (missionId: string) => Promise<MissionRecord>;
  abortActiveMissionsForAgent: (agentId: string) => Promise<void>;
  handleProtocolEvent: (event: AgentProtocolEvent) => Promise<void>;
}

function assertAgentCanAcceptMission(
  agentId: string,
  missions: readonly MissionRecord[],
  excludingMissionId?: string,
): void {
  const activeAgents = useAgentsStore.getState().agents;
  const agentExists = activeAgents.some((agent) => agent.id === agentId);
  if (!agentExists) {
    throw new Error('El agente seleccionado ya no esta activo en la oficina.');
  }

  const busyMission = missions.find(
    (mission) =>
      mission.id !== excludingMissionId &&
      mission.assignedAgentId === agentId &&
      BUSY_MISSION_STATUSES.has(mission.status),
  );

  if (busyMission) {
    throw new Error(
      `El agente ya tiene una mision activa o por aprobar ("${busyMission.title}").`,
    );
  }
}

export const useMissionsStore = create<MissionsStoreState>((set, get) => {
  const persistRunnerUpdate = async (updated: MissionRecord) => {
    set({
      missions: get().missions.map((item) => (item.id === updated.id ? updated : item)),
    });
    await saveMission(updated);
  };

  return {
    missions: [],
    logs: [],
    hydrated: false,

    hydrate: async () => {
      localMissionRunner.cancelAll();
      const [missions, logs] = await Promise.all([listMissions(), listRecentAgentLogs()]);
      set({ missions, logs, hydrated: true });

      // Reanuda automaticamente misiones locales que quedaron en vuelo antes de recargar
      const activeAgentIds = new Set(useAgentsStore.getState().agents.map((a) => a.id));
      for (const mission of missions) {
        const isInFlight =
          mission.status === 'queued' ||
          mission.status === 'planning' ||
          mission.status === 'in_progress';
        if (isInFlight && activeAgentIds.has(mission.assignedAgentId)) {
          localMissionRunner.start(mission, {
            onMissionUpdated: persistRunnerUpdate,
          });
        }
      }
    },

    createAndLaunchMission: async (input) => {
      assertAgentCanAcceptMission(input.assignedAgentId.trim(), get().missions);

      const mission = createMissionEntity(input);
      await saveMission(mission);
      set({ missions: [mission, ...get().missions] });

      localMissionRunner.start(mission, {
        onMissionUpdated: persistRunnerUpdate,
      });

      return mission;
    },

    registerExternalMission: async (input) => {
      assertAgentCanAcceptMission(input.assignedAgentId.trim(), get().missions);

      const created = createMissionEntity(input);
      const planning: MissionRecord = {
        ...created,
        status: 'planning',
      };
      await saveMission(planning);
      set({ missions: [planning, ...get().missions] });
      return planning;
    },

    approveMission: async (missionId, feedback) => {
      const existing = get().missions.find((item) => item.id === missionId);
      if (!existing) {
        throw new Error(`No se encontro la mision "${missionId}".`);
      }

      const approved = resolveMissionApproval(existing, 'approved', feedback ?? null);
      await saveMission(approved);
      set({
        missions: get().missions.map((item) => (item.id === missionId ? approved : item)),
      });

      agentEventBus.publish({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: approved.assignedAgentId,
        timestamp: approved.updatedAt,
        source: 'local',
        type: 'mission.approval_resolved',
        missionId: approved.id,
        decision: 'approved',
        feedback,
      });

      localMissionRunner.finishAndReturnToCoffee(approved, 'waiting_approval');
      return approved;
    },

    rejectMission: async (missionId, feedback) => {
      const existing = get().missions.find((item) => item.id === missionId);
      if (!existing) {
        throw new Error(`No se encontro la mision "${missionId}".`);
      }

      localMissionRunner.cancel(missionId);
      const rejected = resolveMissionApproval(existing, 'rejected', feedback ?? null);
      await saveMission(rejected);
      set({
        missions: get().missions.map((item) => (item.id === missionId ? rejected : item)),
      });

      agentEventBus.publish({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: rejected.assignedAgentId,
        timestamp: rejected.updatedAt,
        source: 'local',
        type: 'agent.status_changed',
        previousStatus: 'waiting_approval',
        nextStatus: 'error',
        missionId: rejected.id,
      });

      agentEventBus.publish({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: rejected.assignedAgentId,
        timestamp: rejected.updatedAt,
        source: 'local',
        type: 'agent.log_appended',
        missionId: rejected.id,
        level: 'error',
        message: `El Jefe solicito ajustes: ${rejected.approvalFeedback ?? 'Revisar entrega.'}`,
      });

      return rejected;
    },

    retryMission: async (missionId) => {
      const existing = get().missions.find((item) => item.id === missionId);
      if (!existing) {
        throw new Error(`No se encontro la mision "${missionId}".`);
      }

      assertAgentCanAcceptMission(existing.assignedAgentId, get().missions, missionId);

      const restarted = resetMissionForRetry(existing);
      await saveMission(restarted);
      set({
        missions: get().missions.map((item) => (item.id === missionId ? restarted : item)),
      });

      localMissionRunner.start(restarted, {
        onMissionUpdated: persistRunnerUpdate,
      });

      return restarted;
    },

    abortActiveMissionsForAgent: async (agentId) => {
      localMissionRunner.cancelForAgent(agentId);
      const nowIso = new Date().toISOString();
      const affected = get().missions.filter(
        (m) => m.assignedAgentId === agentId && BUSY_MISSION_STATUSES.has(m.status),
      );
      if (affected.length === 0) return;

      const updatedList = await Promise.all(
        affected.map(async (mission) => {
          const aborted: MissionRecord = {
            ...mission,
            status: 'error',
            approvalFeedback: 'Agente dado de baja antes de concluir la mision.',
            updatedAt: nowIso,
          };
          await saveMission(aborted);
          return aborted;
        }),
      );

      const byId = new Map(updatedList.map((m) => [m.id, m]));
      set({
        missions: get().missions.map((item) => byId.get(item.id) ?? item),
      });
    },

    handleProtocolEvent: async (event) => {
      if (event.type !== 'agent.log_appended') return;

      const record: AgentLogRecord = {
        id: event.eventId,
        agentId: event.agentId,
        missionId: event.missionId,
        level: event.level,
        message: event.message,
        timestamp: event.timestamp,
      };

      const nextLogs = [record, ...get().logs].slice(0, MAX_IN_MEMORY_LOGS);
      set({ logs: nextLogs });
      await saveAgentLog(record);
    },
  };
});

agentEventBus.subscribe((event) => {
  void useMissionsStore.getState().handleProtocolEvent(event);
});
