import type { InsurerCode } from '../agents/agents.types';

export type DocumentKind =
  | 'tarjeta_circulacion'
  | 'factura'
  | 'poliza_anterior'
  | 'texto_cliente';

export type VehicleUsage = 'particular' | 'plataforma' | 'comercial';

export type CoveragePackage = 'amplia' | 'limitada' | 'rc';

export type PaymentFrequency = 'anual' | 'semestral' | 'trimestral' | 'mensual';

export type SubAgentQuoteStatus =
  | 'pending'
  | 'quoting'
  | 'waiting_approval'
  | 'quoted'
  | 'error';

export type QuoteJobStatus = 'delegated' | 'completed' | 'error';

export interface VehicleIntakeData {
  brand: string;
  model: string;
  year: number | null;
  version: string;
  vin: string;
  plates: string;
  postalCode: string;
  usage: VehicleUsage;
  coverage: CoveragePackage;
  paymentFrequency: PaymentFrequency;
  ownerName: string;
  notes: string;
}

export interface SubAgentQuoteTask {
  agentId: string;
  insurerCode: InsurerCode;
  missionId: string;
  status: SubAgentQuoteStatus;
  annualPremium: number | null;
  monthlyPremium: number | null;
  deductibleDamage: string;
  deductibleTheft: string;
  folio: string;
  sourceLabel: string;
  notes: string;
}

export const DOCUMENT_KIND_LABELS: Record<DocumentKind, string> = {
  tarjeta_circulacion: 'Tarjeta de circulacion',
  factura: 'Factura vehicular',
  poliza_anterior: 'Poliza anterior',
  texto_cliente: 'Texto de cliente',
};

export const COVERAGE_LABELS: Record<CoveragePackage, string> = {
  amplia: 'Amplia',
  limitada: 'Limitada',
  rc: 'Responsabilidad Civil',
};

export const USAGE_LABELS: Record<VehicleUsage, string> = {
  particular: 'Particular',
  plataforma: 'Plataforma (Uber/DiDi)',
  comercial: 'Comercial',
};

export const PAYMENT_LABELS: Record<PaymentFrequency, string> = {
  anual: 'Anual',
  semestral: 'Semestral',
  trimestral: 'Trimestral',
  mensual: 'Mensual',
};

export function createEmptyVehicleIntake(): VehicleIntakeData {
  return {
    brand: '',
    model: '',
    year: null,
    version: '',
    vin: '',
    plates: '',
    postalCode: '',
    usage: 'particular',
    coverage: 'amplia',
    paymentFrequency: 'anual',
    ownerName: '',
    notes: '',
  };
}
