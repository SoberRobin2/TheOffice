import type { AgentSourceMode } from '../agent-protocol/agent-event.types';

export const MAX_AGENTS = 6;

export const AGENT_COZY_PALETTE = [
  { id: 'terracotta', label: 'Terracota', hex: '#D97757' },
  { id: 'sage', label: 'Salvia', hex: '#62855C' },
  { id: 'sky', label: 'Cielo', hex: '#4B7EA8' },
  { id: 'amber', label: 'Ambar', hex: '#D48A29' },
  { id: 'plum', label: 'Ciruela', hex: '#8E6B94' },
  { id: 'coral', label: 'Coral', hex: '#C96A6A' },
] as const;

export interface HireAgentInput {
  name: string;
  role: string;
  specialty: string;
  accentColor: string;
  sourceMode?: AgentSourceMode;
  preferredSlotIndex?: number;
}

export interface UpdateAgentInput {
  name?: string;
  role?: string;
  specialty?: string;
  accentColor?: string;
  sourceMode?: AgentSourceMode;
}

export const DEFAULT_STARTER_AGENT_INPUT: HireAgentInput = {
  name: 'Nova',
  role: 'Especialista General',
  specialty: 'Analisis, organizacion y ejecucion de tareas',
  accentColor: AGENT_COZY_PALETTE[0].hex,
  sourceMode: 'local',
  preferredSlotIndex: 0,
};
