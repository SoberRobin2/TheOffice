import {
  AGENT_PROTOCOL_VERSION,
  type AgentProtocolEvent,
  type BridgeServerMessage,
  type QuoteStartCommand,
} from '../protocol/bridge-messages.types.js';
import type { AxaPortalConfig } from '../security/config-loader.service.js';
import {
  DEFAULT_AXA_WORKER_TIMINGS,
  runAxaWorksitesWorker,
  type AxaWorkerTimings,
  type HumanGateDecision,
} from '../workers/axa-worksites.worker.js';

interface PendingGate {
  agentId: string;
  resolve: (decision: HumanGateDecision) => void;
  reject: (error: Error) => void;
}

export interface QuoteOrchestratorOptions {
  readonly axaConfig: AxaPortalConfig;
  readonly timings?: AxaWorkerTimings;
  readonly completionCooldownMs?: number;
}

export class QuoteOrchestrator {
  private readonly controllers = new Map<string, AbortController>();
  private readonly pendingGates = new Map<string, PendingGate>();
  private readonly cooldownTimers = new Set<ReturnType<typeof setTimeout>>();
  private readonly axaConfig: AxaPortalConfig;
  private readonly timings: AxaWorkerTimings;
  private readonly completionCooldownMs: number;

  constructor(options: QuoteOrchestratorOptions) {
    this.axaConfig = options.axaConfig;
    this.timings = options.timings ?? DEFAULT_AXA_WORKER_TIMINGS;
    this.completionCooldownMs = options.completionCooldownMs ?? 1200;
  }

  async startQuote(
    command: QuoteStartCommand,
    broadcast: (msg: BridgeServerMessage) => void,
  ): Promise<void> {
    if (this.controllers.has(command.missionId)) {
      broadcast({
        type: 'bridge.error',
        missionId: command.missionId,
        message: `La mision ${command.missionId} ya esta en ejecucion en el Bridge.`,
      });
      return;
    }

    const controller = new AbortController();
    this.controllers.set(command.missionId, controller);

    const emitEvent = (event: AgentProtocolEvent) => {
      broadcast({ type: 'bridge.protocol_event', event });
    };

    const waitForHumanGate = (missionId: string): Promise<HumanGateDecision> =>
      new Promise<HumanGateDecision>((resolve, reject) => {
        this.pendingGates.set(missionId, { agentId: command.agentId, resolve, reject });
      });

    try {
      const result = await runAxaWorksitesWorker({
        command,
        config: this.axaConfig,
        signal: controller.signal,
        timings: this.timings,
        emitEvent,
        waitForHumanGate,
      });

      broadcast({
        type: 'quote.result',
        jobId: command.jobId,
        missionId: command.missionId,
        agentId: command.agentId,
        insurerCode: command.insurerCode,
        result,
      });

      const summary = result.annualPremium
        ? `Cotizacion AXA lista (${result.folio}): $${result.annualPremium.toLocaleString('es-MX')} MXN/año.`
        : `Cotizacion AXA finalizada (${result.folio}).`;

      emitEvent({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: command.agentId,
        timestamp: new Date().toISOString(),
        source: 'bridge',
        type: 'agent.status_changed',
        previousStatus: 'working',
        nextStatus: 'completed',
        missionId: command.missionId,
      });

      emitEvent({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: command.agentId,
        timestamp: new Date().toISOString(),
        source: 'bridge',
        type: 'mission.completed',
        missionId: command.missionId,
        deliverableSummary: summary,
      });

      emitEvent({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: command.agentId,
        timestamp: new Date().toISOString(),
        source: 'bridge',
        type: 'agent.log_appended',
        missionId: command.missionId,
        level: 'deliverable',
        message: summary,
      });

      const timer = setTimeout(() => {
        this.cooldownTimers.delete(timer);
        emitEvent({
          protocolVersion: AGENT_PROTOCOL_VERSION,
          eventId: crypto.randomUUID(),
          agentId: command.agentId,
          timestamp: new Date().toISOString(),
          source: 'bridge',
          type: 'agent.status_changed',
          previousStatus: 'completed',
          nextStatus: 'idle',
          missionId: null,
        });
      }, this.completionCooldownMs);
      this.cooldownTimers.add(timer);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Fallo desconocido en worker AXA.';
      emitEvent({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: command.agentId,
        timestamp: new Date().toISOString(),
        source: 'bridge',
        type: 'agent.status_changed',
        previousStatus: 'working',
        nextStatus: 'error',
        missionId: command.missionId,
      });
      emitEvent({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: command.agentId,
        timestamp: new Date().toISOString(),
        source: 'bridge',
        type: 'agent.log_appended',
        missionId: command.missionId,
        level: 'error',
        message,
      });
      broadcast({ type: 'bridge.error', missionId: command.missionId, message });
    } finally {
      this.controllers.delete(command.missionId);
      this.pendingGates.delete(command.missionId);
    }
  }

  resolveHumanGate(
    missionId: string,
    decision: 'approved' | 'rejected',
    feedback: string | undefined,
    broadcast: (msg: BridgeServerMessage) => void,
  ): boolean {
    const pending = this.pendingGates.get(missionId);
    if (!pending) return false;

    this.pendingGates.delete(missionId);
    broadcast({
      type: 'bridge.protocol_event',
      event: {
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: pending.agentId,
        timestamp: new Date().toISOString(),
        source: 'bridge',
        type: 'mission.approval_resolved',
        missionId,
        decision,
        feedback,
      },
    });
    pending.resolve({ decision, feedback });
    return true;
  }

  cancelMission(missionId: string): boolean {
    const controller = this.controllers.get(missionId);
    const pending = this.pendingGates.get(missionId);
    if (pending) {
      this.pendingGates.delete(missionId);
      pending.reject(new Error('Cotizacion cancelada por el Jefe.'));
    }
    if (controller) {
      controller.abort();
      this.controllers.delete(missionId);
      return true;
    }
    return Boolean(pending);
  }

  shutdown(): void {
    for (const timer of this.cooldownTimers) {
      clearTimeout(timer);
    }
    this.cooldownTimers.clear();
    for (const missionId of [...this.controllers.keys()]) {
      this.cancelMission(missionId);
    }
  }
}
