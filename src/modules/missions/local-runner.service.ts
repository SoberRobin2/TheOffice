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
  private readonly agentCooldownTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly missionAgentMap = new Map<string, string>();
  private readonly bus: AgentEventBus;
  private timings: LocalRunnerTimings;

  constructor(
    bus: AgentEventBus = agentEventBus,
    timings: LocalRunnerTimings = DEFAULT_LOCAL_RUNNER_TIMINGS,
  ) {
    this.bus = bus;
    this.timings = timings;
  }

  configureTimings(nextTimings: LocalRunnerTimings): void {
    this.timings = nextTimings;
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

  private clearAgentCooldown(agentId: string): void {
    const timer = this.agentCooldownTimers.get(agentId);
    if (timer) {
      clearTimeout(timer);
      this.agentCooldownTimers.delete(agentId);
    }
  }

  private schedule(
    missionId: string,
    agentId: string,
    delayMs: number,
    task: () => void,
  ): void {
    this.cancel(missionId);
    this.missionAgentMap.set(missionId, agentId);
    const handle = setTimeout(() => {
      this.activeTimers.delete(missionId);
      task();
    }, delayMs);
    this.activeTimers.set(missionId, handle);
  }

  /**
   * Inicia o reanuda una mision (soporta rehidratacion tras recargar la pagina en 'in_progress').
   */
  start(initialMission: MissionRecord, hooks: LocalRunnerHooks): void {
    // Evita que un cooldown previo a cafe pise la nueva mision de este mismo agente
    this.clearAgentCooldown(initialMission.assignedAgentId);

    if (initialMission.status === 'in_progress') {
      this.emitStatus(
        initialMission.assignedAgentId,
        'working',
        'working',
        initialMission.id,
      );
      this.runNextStep(initialMission, hooks);
      return;
    }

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

    this.schedule(
      planningMission.id,
      planningMission.assignedAgentId,
      this.timings.planningDelayMs,
      () => {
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
      },
    );
  }

  private runNextStep(currentMission: MissionRecord, hooks: LocalRunnerHooks): void {
    this.schedule(
      currentMission.id,
      currentMission.assignedAgentId,
      this.timings.stepDurationMs,
      () => {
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
      },
    );
  }

  finishAndReturnToCoffee(mission: MissionRecord, fromStatus: AgentStatus): void {
    this.cancel(mission.id);
    this.clearAgentCooldown(mission.assignedAgentId);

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

    const cooldownHandle = setTimeout(() => {
      this.agentCooldownTimers.delete(mission.assignedAgentId);
      this.emitStatus(mission.assignedAgentId, 'completed', 'idle', null);
      this.emitZone(mission.assignedAgentId, 'coffee_lounge');
      this.emitLog(
        mission.assignedAgentId,
        null,
        'info',
        'Entrega registrada en pizarra. Tomando una pausa en la zona de cafe.',
      );
    }, this.timings.completionCooldownMs);

    this.agentCooldownTimers.set(mission.assignedAgentId, cooldownHandle);
  }

  cancel(missionId: string): void {
    const existing = this.activeTimers.get(missionId);
    if (existing) {
      clearTimeout(existing);
      this.activeTimers.delete(missionId);
    }
    this.missionAgentMap.delete(missionId);
  }

  cancelForAgent(agentId: string): void {
    this.clearAgentCooldown(agentId);
    for (const [missionId, mappedAgentId] of this.missionAgentMap.entries()) {
      if (mappedAgentId === agentId) {
        this.cancel(missionId);
      }
    }
  }

  cancelAll(): void {
    for (const handle of this.activeTimers.values()) {
      clearTimeout(handle);
    }
    for (const handle of this.agentCooldownTimers.values()) {
      clearTimeout(handle);
    }
    this.activeTimers.clear();
    this.agentCooldownTimers.clear();
    this.missionAgentMap.clear();
  }
}

export const localMissionRunner = new LocalMissionRunner();
