import { create } from 'zustand';
import type { AgentRecord } from '../../shared/storage/db';
import type { AgentProtocolEvent } from '../agent-protocol/agent-event.types';
import { agentEventBus } from '../agent-protocol/event-bus.service';
import { listAgents, removeAgent, saveAgent, seedStarterAgentIfEmpty } from './agents.repository';
import {
  applyAgentStatusTransition,
  createAgentEntity,
  updateAgentEntity,
} from './agents.service';
import type { HireAgentInput, UpdateAgentInput } from './agents.types';

interface AgentsStoreState {
  agents: AgentRecord[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  reloadFromDb: () => Promise<void>;
  hireAgent: (input: HireAgentInput) => Promise<AgentRecord>;
  updateAgent: (agentId: string, patch: UpdateAgentInput) => Promise<AgentRecord>;
  dismissAgent: (
    agentId: string,
    onBeforeRemove?: (agentId: string) => Promise<void>,
  ) => Promise<void>;
  handleProtocolEvent: (event: AgentProtocolEvent) => Promise<void>;
}

export const useAgentsStore = create<AgentsStoreState>((set, get) => ({
  agents: [],
  hydrated: false,

  hydrate: async () => {
    const seeded = await seedStarterAgentIfEmpty();
    set({ agents: seeded, hydrated: true });
  },

  reloadFromDb: async () => {
    const fresh = await listAgents();
    set({ agents: fresh, hydrated: true });
  },

  hireAgent: async (input) => {
    const created = createAgentEntity(get().agents, input);
    await saveAgent(created);
    const next = [...get().agents, created].sort((a, b) => a.slotIndex - b.slotIndex);
    set({ agents: next });
    return created;
  },

  updateAgent: async (agentId, patch) => {
    const existing = get().agents.find((item) => item.id === agentId);
    if (!existing) {
      throw new Error(`No se encontro el agente con id "${agentId}".`);
    }
    const updated = updateAgentEntity(existing, patch, undefined, get().agents);
    await saveAgent(updated);
    set({
      agents: get().agents.map((item) => (item.id === agentId ? updated : item)),
    });
    return updated;
  },

  dismissAgent: async (agentId, onBeforeRemove) => {
    if (onBeforeRemove) {
      await onBeforeRemove(agentId);
    }
    await removeAgent(agentId);
    set({
      agents: get().agents.filter((item) => item.id !== agentId),
    });
  },

  handleProtocolEvent: async (event) => {
    const existing = get().agents.find((item) => item.id === event.agentId);
    if (!existing) return;

    let updated: AgentRecord | null = null;

    if (event.type === 'agent.status_changed') {
      updated = applyAgentStatusTransition(
        existing,
        event.nextStatus,
        event.missionId,
        event.timestamp,
      );
    } else if (event.type === 'agent.zone_changed') {
      updated = {
        ...existing,
        currentZone: event.targetZone,
        updatedAt: event.timestamp,
      };
    }

    if (!updated) return;

    set({
      agents: get().agents.map((item) => (item.id === existing.id ? updated : item)),
    });
    await saveAgent(updated);
  },
}));

// Conecta el store al protocolo oficial (Phase 1 local y Phase 2 Bridge)
agentEventBus.subscribe((event) => {
  void useAgentsStore.getState().handleProtocolEvent(event);
});
