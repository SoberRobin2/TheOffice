import { useState } from 'react';
import { CozyIcon } from '../../../shared/icons/CozyIcon';
import type { AgentRecord, QuoteJobRecord } from '../../../shared/storage/db';
import { getInsurerMeta } from '../../agents/agents.types';
import { formatComparisonSummary } from '../quote-director.service';
import { COVERAGE_LABELS, DOCUMENT_KIND_LABELS, type SubAgentQuoteStatus } from '../quotes.types';

interface QuoteComparisonCardProps {
  job: QuoteJobRecord;
  agents: readonly AgentRecord[];
  onFocusAgent: (agentId: string, slotIndex: number) => void;
  onResumeHumanGate?: (missionId: string, decision: 'approved' | 'rejected') => void;
}

const SUBQUOTE_STATUS_META: Record<SubAgentQuoteStatus, { label: string; colorVar: string }> = {
  pending: { label: 'En espera', colorVar: 'var(--color-ink-muted)' },
  quoting: { label: 'Cotizando...', colorVar: 'var(--color-sky)' },
  waiting_approval: { label: 'Requiere aprobacion', colorVar: 'var(--color-amber)' },
  quoted: { label: 'Cotizado', colorVar: 'var(--color-sage)' },
  error: { label: 'Error', colorVar: 'var(--color-danger)' },
};

function formatCurrency(value: number | null): string {
  if (value === null) return '—';
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(value);
}

export function QuoteComparisonCard({
  job,
  agents,
  onFocusAgent,
  onResumeHumanGate,
}: QuoteComparisonCardProps) {
  const [copied, setCopied] = useState(false);

  const bestAnnual = job.subQuotes.reduce<number | null>((min, sq) => {
    if (sq.status !== 'quoted' || sq.annualPremium === null) return min;
    return min === null || sq.annualPremium < min ? sq.annualPremium : min;
  }, null);

  const handleCopy = async () => {
    const summary = formatComparisonSummary(job, agents);
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <CozyIcon name="car" size={14} color="var(--color-accent)" />
            <p className="truncate text-xs font-semibold">
              {job.vehicle.brand} {job.vehicle.model} {job.vehicle.year ?? ''}
            </p>
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
            {DOCUMENT_KIND_LABELS[job.documentKind]} · CP {job.vehicle.postalCode} ·{' '}
            {COVERAGE_LABELS[job.vehicle.coverage]}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copiar comparativo"
          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--color-border)] px-2 py-1 text-[11px] font-medium hover:border-[var(--color-accent)]"
        >
          <CozyIcon name={copied ? 'check' : 'copy'} size={13} />
          <span>{copied ? 'Copiado' : 'Copiar'}</span>
        </button>
      </div>

      <ul className="space-y-2">
        {job.subQuotes.map((sq) => {
          const meta = getInsurerMeta(sq.insurerCode);
          const agent = agents.find((a) => a.id === sq.agentId);
          const statusMeta = SUBQUOTE_STATUS_META[sq.status];
          const isBest =
            bestAnnual !== null && sq.status === 'quoted' && sq.annualPremium === bestAnnual;

          return (
            <li
              key={`${job.id}-${sq.missionId}`}
              className="rounded-xl border px-3 py-2 text-xs"
              style={{
                borderColor: isBest ? 'var(--color-sage)' : 'var(--color-border)',
                backgroundColor: 'var(--color-surface-muted)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: meta.accentColor }}
                  />
                  <span className="font-semibold">{meta.label}</span>
                  {isBest && (
                    <span className="rounded bg-[var(--color-sage)] px-1.5 py-0.5 text-[10px] font-medium text-white">
                      Mejor precio
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium" style={{ color: statusMeta.colorVar }}>
                  {statusMeta.label}
                </span>
              </div>

              {sq.status === 'quoted' && (
                <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold">
                      {formatCurrency(sq.annualPremium)}
                    </span>
                    <span className="ml-1 text-[11px] text-[var(--color-ink-muted)]">
                      /año ({formatCurrency(sq.monthlyPremium)}/mes)
                    </span>
                  </div>
                  <span className="text-[10px] text-[var(--color-ink-muted)]">
                    DM {sq.deductibleDamage} · RT {sq.deductibleTheft} · {sq.folio}
                  </span>
                </div>
              )}

              {sq.status === 'waiting_approval' && onResumeHumanGate && (
                <div className="mt-2 flex gap-1.5 border-t border-[var(--color-border)] pt-2">
                  <button
                    type="button"
                    onClick={() => onResumeHumanGate(sq.missionId, 'approved')}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[var(--color-amber)] px-2 py-1.5 text-[11px] font-semibold text-[#1b1410]"
                  >
                    <CozyIcon name="check" size={13} />
                    <span>Ya complete Login / CAPTCHA — Continuar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onResumeHumanGate(sq.missionId, 'rejected')}
                    aria-label="Cancelar puerta de validacion"
                    className="flex cursor-pointer items-center justify-center rounded-lg border border-[var(--color-danger)] px-2 py-1.5 text-[11px] font-medium text-[var(--color-danger)]"
                  >
                    <CozyIcon name="close" size={13} />
                  </button>
                </div>
              )}

              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--color-ink-muted)]">
                <span>{sq.sourceLabel}</span>
                {agent && (
                  <button
                    type="button"
                    onClick={() => onFocusAgent(agent.id, agent.slotIndex)}
                    className="cursor-pointer font-medium text-[var(--color-accent)] hover:underline"
                  >
                    Ver {agent.name}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
