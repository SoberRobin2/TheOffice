import type { AgentRecord, QuoteJobRecord } from '../../shared/storage/db';
import { getInsurerMeta, type InsurerCode } from '../agents/agents.types';
import type { CreateMissionInput } from '../missions/missions.types';
import {
  COVERAGE_LABELS,
  DOCUMENT_KIND_LABELS,
  PAYMENT_LABELS,
  type DocumentKind,
  type SubAgentQuoteTask,
  type VehicleIntakeData,
} from './quotes.types';

const MIN_VEHICLE_YEAR = 1990;
const MAX_VEHICLE_YEAR = 2027;

export interface MatchedSubAgentsResult {
  readonly matched: AgentRecord[];
  readonly missingInsurers: InsurerCode[];
}

export function validateVehicleForQuoting(vehicle: VehicleIntakeData): void {
  if (!vehicle.brand.trim()) {
    throw new Error('La marca del vehiculo es obligatoria para cotizar.');
  }
  if (!vehicle.model.trim()) {
    throw new Error('La submarca o modelo del vehiculo es obligatorio.');
  }
  if (
    vehicle.year === null ||
    !Number.isInteger(vehicle.year) ||
    vehicle.year < MIN_VEHICLE_YEAR ||
    vehicle.year > MAX_VEHICLE_YEAR
  ) {
    throw new Error(
      `El año del vehiculo debe estar entre ${MIN_VEHICLE_YEAR} y ${MAX_VEHICLE_YEAR}.`,
    );
  }
  if (!/^\d{5}$/.test(vehicle.postalCode.trim())) {
    throw new Error('El codigo postal debe tener exactamente 5 digitos.');
  }
}

export function findQuoteDirector(agents: readonly AgentRecord[]): AgentRecord | null {
  return agents.find((agent) => agent.agentKind === 'quote_director') ?? null;
}

export function matchSpecializedSubAgents(
  agents: readonly AgentRecord[],
  requestedInsurers: readonly InsurerCode[],
): MatchedSubAgentsResult {
  const uniqueRequested = [...new Set(requestedInsurers)];
  const matched: AgentRecord[] = [];
  const missingInsurers: InsurerCode[] = [];

  for (const code of uniqueRequested) {
    const specialist = agents.find(
      (agent) => agent.agentKind === 'insurer_specialist' && agent.insurerCode === code,
    );
    if (specialist) {
      matched.push(specialist);
    } else {
      missingInsurers.push(code);
    }
  }

  return { matched, missingInsurers };
}

export function buildSubAgentMissionInput(
  agent: AgentRecord,
  vehicle: VehicleIntakeData,
  documentKind: DocumentKind,
  requiresApproval = false,
): CreateMissionInput {
  const insurerLabel = agent.insurerCode ? getInsurerMeta(agent.insurerCode).label : agent.role;
  const vehicleTitle = `${vehicle.brand} ${vehicle.model} ${vehicle.year ?? ''}`.trim();
  const docLabel = DOCUMENT_KIND_LABELS[documentKind];

  return {
    title: `Cotizar ${insurerLabel} — ${vehicleTitle}`,
    objective: `Ficha recibida del Director (${docLabel}). CP ${vehicle.postalCode}, cobertura ${COVERAGE_LABELS[vehicle.coverage]}, pago ${PAYMENT_LABELS[vehicle.paymentFrequency]}.`,
    assignedAgentId: agent.id,
    requiresApproval,
    stepLabels: [
      `Preparar sesion en portal ${insurerLabel} Autos`,
      `Capturar ficha: ${vehicleTitle} (CP ${vehicle.postalCode})`,
      `Generar prima ${COVERAGE_LABELS[vehicle.coverage]} y entregar comparativo`,
    ],
  };
}

function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) % 10000;
  }
  return hash;
}

/**
 * Genera un estimado local claramente etiquetado para validar el flujo completo
 * y la tabla comparativa antes de conectar el Bridge Playwright en vivo (Incremento 2.2).
 */
export function buildDryRunQuoteEstimate(
  insurerCode: InsurerCode,
  vehicle: VehicleIntakeData,
): Pick<
  SubAgentQuoteTask,
  'annualPremium' | 'monthlyPremium' | 'deductibleDamage' | 'deductibleTheft' | 'folio' | 'sourceLabel' | 'notes'
> {
  const year = vehicle.year ?? 2022;
  const ageFactor = Math.max(0.75, 1.35 - Math.max(0, 2026 - year) * 0.045);
  const coverageBase =
    vehicle.coverage === 'amplia' ? 11800 : vehicle.coverage === 'limitada' ? 7600 : 4900;
  const usageFactor =
    vehicle.usage === 'plataforma' ? 1.32 : vehicle.usage === 'comercial' ? 1.2 : 1.0;

  const insurerFactors: Record<InsurerCode, number> = {
    axa: 1.02,
    chubb: 0.96,
    gnp: 1.08,
    qualitas: 0.99,
    hdi: 0.94,
    mapfre: 1.05,
  };

  const seed = stableHash(`${insurerCode}-${vehicle.brand}-${vehicle.model}-${vehicle.postalCode}`);
  const jitter = 0.94 + (seed % 13) * 0.01;
  const annualPremium = Math.round(
    (coverageBase * ageFactor * usageFactor * insurerFactors[insurerCode] * jitter) / 10,
  ) * 10;
  const monthlyPremium = Math.round((annualPremium * 1.06) / 12);

  return {
    annualPremium,
    monthlyPremium,
    deductibleDamage: vehicle.coverage === 'rc' ? 'No aplica' : '5%',
    deductibleTheft: vehicle.coverage === 'rc' ? 'No aplica' : '10%',
    folio: `${insurerCode.toUpperCase()}-SIM-${String(seed).padStart(4, '0')}`,
    sourceLabel: 'Estimado local (sin Bridge live)',
    notes: 'Pendiente calibracion live con portal real en Incremento 2.2.',
  };
}

function formatMxn(amount: number | null): string {
  if (amount === null) return 'Pendiente';
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatComparisonSummary(
  job: QuoteJobRecord,
  agents: readonly AgentRecord[],
): string {
  const { vehicle } = job;
  const header = [
    `Comparativo de Seguro Auto — ${vehicle.brand} ${vehicle.model} ${vehicle.year ?? ''}`.trim(),
    vehicle.version ? `Version: ${vehicle.version}` : '',
    `CP: ${vehicle.postalCode} | Cobertura: ${COVERAGE_LABELS[vehicle.coverage]} | Pago: ${PAYMENT_LABELS[vehicle.paymentFrequency]}`,
  ]
    .filter(Boolean)
    .join('\n');

  const sorted = [...job.subQuotes].sort((a, b) => {
    if (a.annualPremium === null && b.annualPremium === null) return 0;
    if (a.annualPremium === null) return 1;
    if (b.annualPremium === null) return -1;
    return a.annualPremium - b.annualPremium;
  });

  const rows = sorted.map((sq) => {
    const meta = getInsurerMeta(sq.insurerCode);
    const agent = agents.find((a) => a.id === sq.agentId);
    const ownerTag = agent ? ` (${agent.name})` : '';
    if (sq.status === 'quoted' && sq.annualPremium !== null) {
      return `- ${meta.label}${ownerTag}: ${formatMxn(sq.annualPremium)}/año (${formatMxn(sq.monthlyPremium)}/mes) | Deducibles DM ${sq.deductibleDamage} / RT ${sq.deductibleTheft} | Folio ${sq.folio}`;
    }
    if (sq.status === 'waiting_approval') {
      return `- ${meta.label}${ownerTag}: Esperando aprobacion/login del Jefe`;
    }
    if (sq.status === 'error') {
      return `- ${meta.label}${ownerTag}: Error (${sq.notes || 'Revisar portal'})`;
    }
    return `- ${meta.label}${ownerTag}: Cotizando...`;
  });

  return `${header}\n\n${rows.join('\n')}`;
}
