import type { AgentRecord } from '../../shared/storage/db';
import type { AgentStatus, OfficeZone } from '../agent-protocol/agent-event.types';
import { MAX_AGENTS, type HireAgentInput, type UpdateAgentInput } from './agents.types';

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

function normalizeRequiredText(value: string, fieldLabel: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`El campo "${fieldLabel}" es obligatorio.`);
  }
  return trimmed;
}

function assertHexColor(color: string): string {
  const trimmed = color.trim();
  if (!HEX_COLOR_REGEX.test(trimmed)) {
    throw new Error(`Color de acento invalido: "${color}". Usa formato hexadecimal #RRGGBB.`);
  }
  return trimmed;
}

export function findNextAvailableSlot(existingAgents: readonly AgentRecord[]): number | null {
  const occupied = new Set(existingAgents.map((agent) => agent.slotIndex));
  for (let slot = 0; slot < MAX_AGENTS; slot++) {
    if (!occupied.has(slot)) {
      return slot;
    }
  }
  return null;
}

export function getTargetZoneForStatus(status: AgentStatus): OfficeZone {
  switch (status) {
    case 'idle':
      return 'coffee_lounge';
    case 'planning':
    case 'completed':
      return 'mission_wall';
    case 'working':
    case 'waiting_approval':
    case 'error':
      return 'agent_desk';
  }
}

export function createAgentEntity(
  existingAgents: readonly AgentRecord[],
  input: HireAgentInput,
  nowIso: string = new Date().toISOString(),
  id: string = crypto.randomUUID(),
): AgentRecord {
  if (existingAgents.length >= MAX_AGENTS) {
    throw new Error(`La oficina boutique ya alcanzo el limite maximo de ${MAX_AGENTS} agentes.`);
  }

  const name = normalizeRequiredText(input.name, 'nombre');
  const role = normalizeRequiredText(input.role, 'rol');
  const specialty = input.specialty.trim() || role;
  const accentColor = assertHexColor(input.accentColor);

  const occupied = new Set(existingAgents.map((agent) => agent.slotIndex));
  let slotIndex: number | null = null;

  if (input.preferredSlotIndex !== undefined) {
    if (
      !Number.isInteger(input.preferredSlotIndex) ||
      input.preferredSlotIndex < 0 ||
      input.preferredSlotIndex >= MAX_AGENTS
    ) {
      throw new Error(`El escritorio ${input.preferredSlotIndex} esta fuera de rango (0..5).`);
    }
    if (occupied.has(input.preferredSlotIndex)) {
      throw new Error(`El escritorio ${input.preferredSlotIndex + 1} ya esta ocupado.`);
    }
    slotIndex = input.preferredSlotIndex;
  } else {
    slotIndex = findNextAvailableSlot(existingAgents);
  }

  if (slotIndex === null) {
    throw new Error('No quedan escritorios libres en la oficina.');
  }

  return {
    id,
    slotIndex,
    name,
    role,
    specialty,
    accentColor,
    sourceMode: input.sourceMode ?? 'local',
    status: 'idle',
    currentZone: 'coffee_lounge',
    currentMissionId: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function updateAgentEntity(
  agent: AgentRecord,
  patch: UpdateAgentInput,
  nowIso: string = new Date().toISOString(),
): AgentRecord {
  return {
    ...agent,
    name: patch.name !== undefined ? normalizeRequiredText(patch.name, 'nombre') : agent.name,
    role: patch.role !== undefined ? normalizeRequiredText(patch.role, 'rol') : agent.role,
    specialty: patch.specialty !== undefined ? patch.specialty.trim() : agent.specialty,
    accentColor:
      patch.accentColor !== undefined ? assertHexColor(patch.accentColor) : agent.accentColor,
    sourceMode: patch.sourceMode ?? agent.sourceMode,
    updatedAt: nowIso,
  };
}

export function applyAgentStatusTransition(
  agent: AgentRecord,
  nextStatus: AgentStatus,
  missionId: string | null,
  nowIso: string = new Date().toISOString(),
): AgentRecord {
  return {
    ...agent,
    status: nextStatus,
    currentZone: getTargetZoneForStatus(nextStatus),
    currentMissionId: nextStatus === 'idle' ? null : missionId,
    updatedAt: nowIso,
  };
}
