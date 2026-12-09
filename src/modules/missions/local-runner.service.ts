import type { MissionRecord } from '../../shared/storage/db';
import {
  AGENT_PROTOCOL_VERSION,
  type AgentLogLevel,
  type AgentStatus,
  type OfficeZone,
} from '../agent-protocol/agent-event.types';
import { AgentEventBus, agentEventBus } from '../agent-protocol/event-bus.service';
import {
  advanceMissionStep,
  startMissionExecution,
  startMissionPlanning,
} from './missions.service';

export interface LocalRunnerTimings {
  readonly planningDelayMs: number;
  readonly stepDurationMs: number;
  readonly completionCooldownMs: number;
}

export const DEFAULT_LOCAL_RUNNER_TIMINGS: LocalRunnerTimings = {
  planningDelayMs: 2400,
  stepDurationMs: 2800,
  completionCooldownMs: 2400,
};

export interface LocalRunnerHooks {
  onMissionUpdated: (mission: MissionRecord) => Promise<void> | void;
}

/**
 * Ejecutor local paso a paso para Fase 1.
 * Produce exactamente los mismos eventos AgentEventProtocol que emitira
 * el micro-servidor TheOffice Bridge en Fase 2.
 */
export class LocalMissionRunner {
  private readonly activeTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly bus: AgentEventBus;
  private readonly timings: LocalRunnerTimings;

  constructor(
    bus: AgentEventBus = agentEventBus,
    timings: LocalRunnerTimings = DEFAULT_LOCAL_RUNNER_TIMINGS,
  ) {
    this.bus = bus;
    this.timings = timings;
  }

  private emitStatus(
    agentId: string,
    previousStatus: AgentStatus,
    nextStatus: AgentStatus,
    missionId: string | null,
  ): void {
    this.bus.publish({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId,
      timestamp: new Date().toISOString(),
      source: 'local',
      type: 'agent.status_changed',
      previousStatus,
      nextStatus,
      missionId,
    });
  }

  private emitLog(
    agentId: string,
    missionId: string | null,
    level: AgentLogLevel,
    message: string,
  ): void {
    this.bus.publish({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId,
      timestamp: new Date().toISOString(),
      source: 'local',
      type: 'agent.log_appended',
      missionId,
      level,
      message,
    });
  }

  private emitZone(agentId: string, targetZone: OfficeZone): void {
    this.bus.publish({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId,
      timestamp: new Date().toISOString(),
      source: 'local',
      type: 'agent.zone_changed',
      targetZone,
    });
  }

  private schedule(missionId: string, delayMs: number, task: () => void): void {
    this.cancel(missionId);
    const handle = setTimeout(() => {
      this.activeTimers.delete(missionId);
      task();
    }, delayMs);
    this.activeTimers.set(missionId, handle);
  }

  start(initialMission: MissionRecord, hooks: LocalRunnerHooks): void {
    const planningMission =
      initialMission.status === 'planning'
        ? initialMission
        : startMissionPlanning(initialMission);

    void hooks.onMissionUpdated(planningMission);
    this.emitStatus(planningMission.assignedAgentId, 'idle', 'planning', planningMission.id);
    this.emitLog(
      planningMission.assignedAgentId,
      planningMission.id,
      'info',
      `Revisando en pizarra la mision "${planningMission.title}".`,
    );

    this.schedule(planningMission.id, this.timings.planningDelayMs, () => {
      const executing = startMissionExecution(planningMission);
      void hooks.onMissionUpdated(executing);
      this.emitStatus(executing.assignedAgentId, 'planning', 'working', executing.id);
      this.emitLog(
        executing.assignedAgentId,
        executing.id,
        'progress',
        `Iniciando ejecucion en escritorio (${executing.steps.length} pasos).`,
      );
      this.runNextStep(executing, hooks);
    });
  }

  private runNextStep(currentMission: MissionRecord, hooks: LocalRunnerHooks): void {
    this.schedule(currentMission.id, this.timings.stepDurationMs, () => {
      const { updated, completedStepLabel } = advanceMissionStep(currentMission);
      void hooks.onMissionUpdated(updated);

      this.emitLog(
        updated.assignedAgentId,
        updated.id,
        'progress',
        `Paso completado: ${completedStepLabel}.`,
      );

      if (updated.status === 'in_progress') {
        this.runNextStep(updated, hooks);
        return;
      }

      if (updated.status === 'waiting_approval') {
        this.emitStatus(updated.assignedAgentId, 'working', 'waiting_approval', updated.id);
        this.bus.publish({
          protocolVersion: AGENT_PROTOCOL_VERSION,
          eventId: crypto.randomUUID(),
          agentId: updated.assignedAgentId,
          timestamp: new Date().toISOString(),
          source: 'local',
          type: 'mission.approval_requested',
          missionId: updated.id,
          summary: updated.deliverableSummary,
        });
        this.emitLog(
          updated.assignedAgentId,
          updated.id,
          'approval',
          `Entrega lista. Esperando visto bueno del Jefe para "${updated.title}".`,
        );
        return;
      }

      this.finishAndReturnToCoffee(updated, 'working');
    });
  }

  finishAndReturnToCoffee(mission: MissionRecord, fromStatus: AgentStatus): void {
    this.emitStatus(mission.assignedAgentId, fromStatus, 'completed', mission.id);
    this.bus.publish({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId: mission.assignedAgentId,
      timestamp: new Date().toISOString(),
      source: 'local',
      type: 'mission.completed',
      missionId: mission.id,
      deliverableSummary: mission.deliverableSummary,
    });
    this.emitLog(
      mission.assignedAgentId,
      mission.id,
      'deliverable',
      mission.deliverableSummary || `Mision "${mission.title}" entregada.`,
    );

    this.schedule(mission.id, this.timings.completionCooldownMs, () => {
      this.emitStatus(mission.assignedAgentId, 'completed', 'idle', null);
      this.emitZone(mission.assignedAgentId, 'coffee_lounge');
      this.emitLog(
        mission.assignedAgentId,
        null,
        'info',
        'Entrega registrada en pizarra. Tomando una pausa en la zona de cafe.',
      );
    });
  }

  cancel(missionId: string): void {
    const existing = this.activeTimers.get(missionId);
    if (existing) {
      clearTimeout(existing);
      this.activeTimers.delete(missionId);
    }
  }

  cancelAll(): void {
    for (const handle of this.activeTimers.values()) {
      clearTimeout(handle);
    }
    this.activeTimers.clear();
  }
}

export const localMissionRunner = new LocalMissionRunner();
