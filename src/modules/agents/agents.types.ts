import type { AgentSourceMode } from '../agent-protocol/agent-event.types';

export const MAX_AGENTS = 6;

export type AgentKind = 'general' | 'quote_director' | 'insurer_specialist';

export type InsurerCode = 'axa' | 'chubb' | 'gnp' | 'qualitas' | 'hdi' | 'mapfre';

export interface InsurerMeta {
  readonly code: InsurerCode;
  readonly label: string;
  readonly accentColor: string;
  readonly defaultSpecialty: string;
}

export const INSURER_CATALOG = [
  {
    code: 'axa',
    label: 'AXA',
    accentColor: '#3B62B8',
    defaultSpecialty: 'Cotizacion Autos en portal AXA MotorWorksites',
  },
  {
    code: 'chubb',
    label: 'Chubb',
    accentColor: '#C96A6A',
    defaultSpecialty: 'Cotizacion Autos en portal Chubb / ABA',
  },
  {
    code: 'gnp',
    label: 'GNP',
    accentColor: '#D48A29',
    defaultSpecialty: 'Cotizacion Autos en portal GNP Soy Cliente / Agentes',
  },
  {
    code: 'qualitas',
    label: 'Qualitas',
    accentColor: '#8E6B94',
    defaultSpecialty: 'Cotizacion Autos en portal Qualitas',
  },
  {
    code: 'hdi',
    label: 'HDI',
    accentColor: '#62855C',
    defaultSpecialty: 'Cotizacion Autos en portal HDI',
  },
  {
    code: 'mapfre',
    label: 'Mapfre',
    accentColor: '#B84A39',
    defaultSpecialty: 'Cotizacion Autos en portal Mapfre',
  },
] as const satisfies readonly InsurerMeta[];

export function getInsurerMeta(code: InsurerCode): InsurerMeta {
  return INSURER_CATALOG.find((item) => item.code === code) ?? INSURER_CATALOG[0]!;
}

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
  agentKind?: AgentKind;
  insurerCode?: InsurerCode | null;
}

export interface UpdateAgentInput {
  name?: string;
  role?: string;
  specialty?: string;
  accentColor?: string;
  sourceMode?: AgentSourceMode;
  agentKind?: AgentKind;
  insurerCode?: InsurerCode | null;
}

export const DEFAULT_STARTER_AGENT_INPUT: HireAgentInput = {
  name: 'Nova',
  role: 'Especialista General',
  specialty: 'Analisis, organizacion y ejecucion de tareas',
  accentColor: AGENT_COZY_PALETTE[0].hex,
  sourceMode: 'local',
  preferredSlotIndex: 0,
  agentKind: 'general',
  insurerCode: null,
};

export const QUOTE_DIRECTOR_PRESET: HireAgentInput = {
  name: 'Director',
  role: 'Director de Cotizaciones',
  specialty: 'Recibe tarjeta de circulación/factura, valida datos y delega a especialistas',
  accentColor: '#D48A29',
  sourceMode: 'local',
  agentKind: 'quote_director',
  insurerCode: null,
};

export const AXA_SPECIALIST_PRESET: HireAgentInput = {
  name: 'AXA Bot',
  role: 'Cotizador AXA Autos',
  specialty: INSURER_CATALOG[0].defaultSpecialty,
  accentColor: INSURER_CATALOG[0].accentColor,
  sourceMode: 'local',
  agentKind: 'insurer_specialist',
  insurerCode: 'axa',
};

export const CHUBB_SPECIALIST_PRESET: HireAgentInput = {
  name: 'Chubb Bot',
  role: 'Cotizador Chubb Autos',
  specialty: INSURER_CATALOG[1].defaultSpecialty,
  accentColor: INSURER_CATALOG[1].accentColor,
  sourceMode: 'local',
  agentKind: 'insurer_specialist',
  insurerCode: 'chubb',
};
