import { create } from 'zustand';
import type { QuoteJobRecord } from '../../shared/storage/db';
import {
  AGENT_PROTOCOL_VERSION,
  type AgentProtocolEvent,
} from '../agent-protocol/agent-event.types';
import { agentEventBus } from '../agent-protocol/event-bus.service';
import { useAgentsStore } from '../agents/agents.store';
import {
  AXA_SPECIALIST_PRESET,
  CHUBB_SPECIALIST_PRESET,
  QUOTE_DIRECTOR_PRESET,
  getInsurerMeta,
  type InsurerCode,
} from '../agents/agents.types';
import type { BridgeQuoteResultMessage } from '../bridge/bridge.types';
import { useBridgeStore } from '../bridge/bridge.store';
import { useMissionsStore } from '../missions/missions.store';
import {
  buildDryRunQuoteEstimate,
  buildSubAgentMissionInput,
  findQuoteDirector,
  matchSpecializedSubAgents,
  validateVehicleForQuoting,
} from './quote-director.service';
import { listQuoteJobs, saveQuoteJob } from './quotes.repository';
import {
  DOCUMENT_KIND_LABELS,
  type DocumentKind,
  type QuoteJobStatus,
  type SubAgentQuoteTask,
  type VehicleIntakeData,
} from './quotes.types';

export interface SubmitQuoteJobInput {
  documentKind: DocumentKind;
  sourceDocumentName: string;
  rawExtractedText: string;
  vehicle: VehicleIntakeData;
  requestedInsurers: readonly InsurerCode[];
  requireSubAgentApproval?: boolean;
}

interface QuotesStoreState {
  jobs: QuoteJobRecord[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setupQuotingOfficeTeam: () => Promise<{ createdCount: number }>;
  submitAndDelegateQuoteJob: (input: SubmitQuoteJobInput) => Promise<{
    job: QuoteJobRecord;
    missingInsurers: InsurerCode[];
  }>;
  applyBridgeQuoteResult: (message: BridgeQuoteResultMessage) => Promise<void>;
  resumeBridgeHumanGate: (
    missionId: string,
    decision: 'approved' | 'rejected',
    feedback?: string,
  ) => void;
  syncFromProtocolEvent: (event: AgentProtocolEvent) => Promise<void>;
}

const DIRECTOR_TIMERS = new Set<ReturnType<typeof setTimeout>>();

function deriveJobStatus(subQuotes: readonly SubAgentQuoteTask[]): QuoteJobStatus {
  if (subQuotes.length === 0) return 'error';
  if (subQuotes.every((sq) => sq.status === 'quoted')) return 'completed';
  if (subQuotes.every((sq) => sq.status === 'error')) return 'error';
  if (subQuotes.every((sq) => sq.status === 'quoted' || sq.status === 'error')) {
    return 'completed';
  }
  return 'delegated';
}

export const useQuotesStore = create<QuotesStoreState>((set, get) => ({
  jobs: [],
  hydrated: false,

  hydrate: async () => {
    const jobs = await listQuoteJobs();
    set({ jobs, hydrated: true });
  },

  setupQuotingOfficeTeam: async () => {
    const agentsStore = useAgentsStore.getState();
    let createdCount = 0;

    const current = () => useAgentsStore.getState().agents;

    if (!findQuoteDirector(current())) {
      await agentsStore.hireAgent(QUOTE_DIRECTOR_PRESET);
      createdCount++;
    }

    const hasAxa = current().some(
      (a) => a.agentKind === 'insurer_specialist' && a.insurerCode === 'axa',
    );
    if (!hasAxa) {
      await agentsStore.hireAgent(AXA_SPECIALIST_PRESET);
      createdCount++;
    }

    const hasChubb = current().some(
      (a) => a.agentKind === 'insurer_specialist' && a.insurerCode === 'chubb',
    );
    if (!hasChubb) {
      await agentsStore.hireAgent(CHUBB_SPECIALIST_PRESET);
      createdCount++;
    }

    return { createdCount };
  },

  submitAndDelegateQuoteJob: async (input) => {
    validateVehicleForQuoting(input.vehicle);

    if (input.requestedInsurers.length === 0) {
      throw new Error('Selecciona al menos una aseguradora para cotizar.');
    }

    const agents = useAgentsStore.getState().agents;
    const director = findQuoteDirector(agents);
    if (!director) {
      throw new Error(
        'No hay Director de Cotizaciones en la oficina. Usa "Armar Oficina de Cotizacion" primero.',
      );
    }

    const { matched, missingInsurers } = matchSpecializedSubAgents(
      agents,
      input.requestedInsurers,
    );
    if (matched.length === 0) {
      const missingLabels = missingInsurers.map((c) => getInsurerMeta(c).label).join(', ');
      throw new Error(
        `No hay subagentes especializados activos para: ${missingLabels}. Contratalos primero.`,
      );
    }

    const matchedIds = new Set(matched.map((a) => a.id));
    const existingBusy = useMissionsStore.getState().missions.find(
      (m) =>
        matchedIds.has(m.assignedAgentId) &&
        (m.status === 'queued' ||
          m.status === 'planning' ||
          m.status === 'in_progress' ||
          m.status === 'waiting_approval'),
    );
    if (existingBusy) {
      const busyAgent = matched.find((a) => a.id === existingBusy.assignedAgentId);
      throw new Error(
        `El especialista ${busyAgent?.name ?? 'seleccionado'} ya tiene una cotizacion activa ("${existingBusy.title}").`,
      );
    }

    const nowIso = new Date().toISOString();
    const docLabel = DOCUMENT_KIND_LABELS[input.documentKind];
    const vehicleLabel = `${input.vehicle.brand} ${input.vehicle.model} ${input.vehicle.year ?? ''}`.trim();

    // Director recibe documento, valida y delega (coreografia real sobre el bus de eventos)
    agentEventBus.publish({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId: director.id,
      timestamp: nowIso,
      source: 'local',
      type: 'agent.status_changed',
      previousStatus: director.status,
      nextStatus: 'planning',
      missionId: null,
    });
    agentEventBus.publish({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId: director.id,
      timestamp: nowIso,
      source: 'local',
      type: 'agent.log_appended',
      missionId: null,
      level: 'info',
      message: `Recibi ${docLabel} (${input.sourceDocumentName || 'texto'}) para ${vehicleLabel}. Delegando a ${matched.map((a) => a.name).join(', ')}.`,
    });

    // Despachar misiones en paralelo (via Bridge para AXA cuando este conectado)
    const missionsStore = useMissionsStore.getState();
    const bridgeState = useBridgeStore.getState();
    const jobId = crypto.randomUUID();
    const launched = await Promise.all(
      matched.map(async (agent) => {
        const missionInput = buildSubAgentMissionInput(
          agent,
          input.vehicle,
          input.documentKind,
          input.requireSubAgentApproval ?? false,
        );
        const useBridgeForAgent =
          bridgeState.status === 'connected' &&
          agent.insurerCode === 'axa' &&
          bridgeState.workers.includes('axa');

        if (useBridgeForAgent) {
          const mission = await missionsStore.registerExternalMission(missionInput);
          const sent = bridgeState.sendStartQuote({
            jobId,
            missionId: mission.id,
            agentId: agent.id,
            insurerCode: 'axa',
            vehicle: { ...input.vehicle },
          });
          if (!sent) {
            throw new Error('No se pudo enviar la cotizacion al Bridge AXA.');
          }
          const task: SubAgentQuoteTask = {
            agentId: agent.id,
            insurerCode: agent.insurerCode!,
            missionId: mission.id,
            status: 'quoting',
            annualPremium: null,
            monthlyPremium: null,
            deductibleDamage: '',
            deductibleTheft: '',
            folio: '',
            sourceLabel: 'Bridge AXA conectado...',
            notes: '',
          };
          return task;
        }

        const mission = await missionsStore.createAndLaunchMission(missionInput);
        const task: SubAgentQuoteTask = {
          agentId: agent.id,
          insurerCode: agent.insurerCode!,
          missionId: mission.id,
          status: 'quoting',
          annualPremium: null,
          monthlyPremium: null,
          deductibleDamage: '',
          deductibleTheft: '',
          folio: '',
          sourceLabel: 'Cotizando...',
          notes: '',
        };
        return task;
      }),
    );

    const job: QuoteJobRecord = {
      id: jobId,
      directorAgentId: director.id,
      documentKind: input.documentKind,
      sourceDocumentName: input.sourceDocumentName || 'Captura directa',
      rawExtractedText: input.rawExtractedText,
      vehicle: { ...input.vehicle },
      status: 'delegated',
      subQuotes: launched,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    set({ jobs: [job, ...get().jobs] });
    await saveQuoteJob(job);

    // Tras la entrega en pizarra, el Director vuelve a descanso
    const cooldown = setTimeout(() => {
      DIRECTOR_TIMERS.delete(cooldown);
      agentEventBus.publish({
        protocolVersion: AGENT_PROTOCOL_VERSION,
        eventId: crypto.randomUUID(),
        agentId: director.id,
        timestamp: new Date().toISOString(),
        source: 'local',
        type: 'agent.status_changed',
        previousStatus: 'planning',
        nextStatus: 'idle',
        missionId: null,
      });
    }, 2600);
    DIRECTOR_TIMERS.add(cooldown);

    return { job, missingInsurers };
  },

  applyBridgeQuoteResult: async (message) => {
    const job = get().jobs.find((item) => item.id === message.jobId);
    if (!job) return;

    const updatedSubQuotes = job.subQuotes.map((sq) => {
      if (sq.missionId !== message.missionId) return sq;
      return {
        ...sq,
        status: 'quoted' as const,
        annualPremium: message.result.annualPremium,
        monthlyPremium: message.result.monthlyPremium,
        deductibleDamage: message.result.deductibleDamage,
        deductibleTheft: message.result.deductibleTheft,
        folio: message.result.folio,
        sourceLabel: message.result.sourceLabel,
        notes: message.result.notes,
      };
    });

    const updatedJob: QuoteJobRecord = {
      ...job,
      status: deriveJobStatus(updatedSubQuotes),
      subQuotes: updatedSubQuotes,
      updatedAt: new Date().toISOString(),
    };

    set({
      jobs: get().jobs.map((item) => (item.id === updatedJob.id ? updatedJob : item)),
    });
    await saveQuoteJob(updatedJob);
  },

  resumeBridgeHumanGate: (missionId, decision, feedback) => {
    useBridgeStore.getState().sendResumeHumanGate(missionId, decision, feedback);
  },

  syncFromProtocolEvent: async (event) => {
    const { jobs } = get();
    if (jobs.length === 0) return;

    const targetMissionId =
      event.type === 'mission.completed' ||
      event.type === 'mission.approval_requested' ||
      event.type === 'agent.status_changed'
        ? event.missionId
        : null;

    if (!targetMissionId) return;

    const jobIndex = jobs.findIndex((job) =>
      job.subQuotes.some((sq) => sq.missionId === targetMissionId),
    );
    if (jobIndex === -1) return;

    const currentJob = jobs[jobIndex]!;
    let changed = false;

    const updatedSubQuotes = currentJob.subQuotes.map((sq) => {
      if (sq.missionId !== targetMissionId) return sq;

      if (event.type === 'mission.completed') {
        changed = true;
        // No sobrescribir un resultado real recibido previamente desde TheOffice Bridge
        if (sq.status === 'quoted' && sq.folio && !sq.sourceLabel.startsWith('Cotizando')) {
          return sq;
        }
        const estimate = buildDryRunQuoteEstimate(sq.insurerCode, currentJob.vehicle);
        return {
          ...sq,
          status: 'quoted' as const,
          ...estimate,
        };
      }

      if (event.type === 'mission.approval_requested') {
        changed = true;
        return { ...sq, status: 'waiting_approval' as const, sourceLabel: 'Esperando aprobacion' };
      }

      if (event.type === 'agent.status_changed' && event.nextStatus === 'error') {
        changed = true;
        return { ...sq, status: 'error' as const, sourceLabel: 'Error / Ajuste requerido' };
      }

      if (event.type === 'agent.status_changed' && event.nextStatus === 'working') {
        changed = true;
        return { ...sq, status: 'quoting' as const, sourceLabel: 'Cotizando en portal...' };
      }

      return sq;
    });

    if (!changed) return;

    const updatedJob: QuoteJobRecord = {
      ...currentJob,
      status: deriveJobStatus(updatedSubQuotes),
      subQuotes: updatedSubQuotes,
      updatedAt: event.timestamp,
    };

    set({
      jobs: get().jobs.map((item) => (item.id === updatedJob.id ? updatedJob : item)),
    });
    await saveQuoteJob(updatedJob);
  },
}));

agentEventBus.subscribe((event) => {
  void useQuotesStore.getState().syncFromProtocolEvent(event);
});
