import { useMemo, useState } from 'react';
import { CozyIcon } from '../../../shared/icons/CozyIcon';
import type { AgentRecord } from '../../../shared/storage/db';
import type { AgentStatus } from '../../agent-protocol/agent-event.types';
import { useMissionsStore } from '../../missions/missions.store';
import { useAgentsStore } from '../agents.store';

interface AgentInspectorDrawerProps {
  agent: AgentRecord;
  onClose: () => void;
  onEdit: (agent: AgentRecord) => void;
  onAssignMission: (agentId: string) => void;
}

const STATUS_META: Record<AgentStatus, { label: string; colorVar: string }> = {
  idle: { label: 'Libre (Zona de cafe)', colorVar: 'var(--color-ink-muted)' },
  planning: { label: 'Planeando en pizarra', colorVar: 'var(--color-sky)' },
  working: { label: 'Trabajando en escritorio', colorVar: 'var(--color-sage)' },
  waiting_approval: { label: 'Esperando tu aprobacion', colorVar: 'var(--color-amber)' },
  error: { label: 'Requiere ajustes', colorVar: 'var(--color-danger)' },
  completed: { label: 'Entrega registrada', colorVar: 'var(--color-sage)' },
};

export function AgentInspectorDrawer({
  agent,
  onClose,
  onEdit,
  onAssignMission,
}: AgentInspectorDrawerProps) {
  const missions = useMissionsStore((state) => state.missions);
  const logs = useMissionsStore((state) => state.logs);
  const approveMission = useMissionsStore((state) => state.approveMission);
  const rejectMission = useMissionsStore((state) => state.rejectMission);
  const retryMission = useMissionsStore((state) => state.retryMission);
  const abortActiveMissionsForAgent = useMissionsStore(
    (state) => state.abortActiveMissionsForAgent,
  );
  const dismissAgent = useAgentsStore((state) => state.dismissAgent);

  const [rejectFeedback, setRejectFeedback] = useState('');
  const [confirmDismiss, setConfirmDismiss] = useState(false);

  const activeMission = useMemo(
    () =>
      (agent.currentMissionId
        ? missions.find((m) => m.id === agent.currentMissionId)
        : undefined) ??
      missions.find((m) => m.assignedAgentId === agent.id && m.status !== 'completed'),
    [missions, agent.currentMissionId, agent.id],
  );

  const lastCompletedMission = useMemo(
    () => missions.find((m) => m.assignedAgentId === agent.id && m.status === 'completed'),
    [missions, agent.id],
  );

  const agentLogs = useMemo(
    () => logs.filter((entry) => entry.agentId === agent.id).slice(0, 25),
    [logs, agent.id],
  );

  const statusMeta = STATUS_META[agent.status];

  const handleDismiss = async () => {
    await dismissAgent(agent.id, abortActiveMissionsForAgent);
    onClose();
  };

  return (
    <aside
      aria-label={`Inspector de ${agent.name}`}
      className="cozy-panel pointer-events-auto fixed top-20 right-4 bottom-24 z-30 flex w-[min(92vw,370px)] flex-col overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-sm"
            style={{ backgroundColor: agent.accentColor }}
          >
            {agent.name.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <h2 className="text-sm font-semibold leading-tight">{agent.name}</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              {agent.role} · Escritorio {agent.slotIndex + 1}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar inspector de agente"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-ink)]"
        >
          <CozyIcon name="close" size={16} />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Estado actual y especialidad */}
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--color-ink-muted)]">Estado en vivo</span>
            <span className="font-semibold" style={{ color: statusMeta.colorVar }}>
              {statusMeta.label}
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--color-ink-muted)]">{agent.specialty}</p>
        </div>

        {/* Mision activa */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-[var(--color-ink-muted)] uppercase">
              Mision actual
            </h3>
            <button
              type="button"
              onClick={() => onAssignMission(agent.id)}
              className="flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--color-accent)] hover:underline"
            >
              <CozyIcon name="plus" size={14} />
              <span>Nueva mision</span>
            </button>
          </div>

          {activeMission ? (
            <div className="space-y-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3">
              <div>
                <p className="text-sm font-semibold">{activeMission.title}</p>
                <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                  {activeMission.objective}
                </p>
              </div>

              <ul className="space-y-1">
                {activeMission.steps.map((step) => (
                  <li key={step.id} className="flex items-center gap-2 text-xs">
                    <CozyIcon
                      name={step.completed ? 'checkCircle' : 'play'}
                      size={14}
                      color={step.completed ? 'var(--color-sage)' : 'var(--color-ink-muted)'}
                    />
                    <span className={step.completed ? 'line-through opacity-70' : ''}>
                      {step.label}
                    </span>
                  </li>
                ))}
              </ul>

              {activeMission.status === 'waiting_approval' && (
                <div className="space-y-2 border-t border-[var(--color-border)] pt-2.5">
                  <input
                    type="text"
                    placeholder="Comentario opcional para el agente..."
                    value={rejectFeedback}
                    onChange={(event) => setRejectFeedback(event.target.value)}
                    className="cozy-input text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void approveMission(activeMission.id, rejectFeedback || undefined);
                        setRejectFeedback('');
                      }}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-sage)] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      <CozyIcon name="check" size={14} />
                      <span>Aprobar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void rejectMission(activeMission.id, rejectFeedback || undefined);
                        setRejectFeedback('');
                      }}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--color-danger)] px-3 py-1.5 text-xs font-medium text-[var(--color-danger)]"
                    >
                      <CozyIcon name="alert" size={14} />
                      <span>Ajustar</span>
                    </button>
                  </div>
                </div>
              )}

              {activeMission.status === 'error' && (
                <button
                  type="button"
                  onClick={() => void retryMission(activeMission.id)}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-[var(--color-accent-ink)]"
                >
                  <CozyIcon name="refresh" size={14} />
                  <span>Reintentar mision</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="rounded-xl border border-dashed border-[var(--color-border)] p-3 text-xs text-[var(--color-ink-muted)]">
                Sin mision activa. Puedes asignarle una desde aqui o desde la Pizarra.
              </p>
              {lastCompletedMission && (
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2 text-xs">
                  <span className="font-medium text-[var(--color-sage)]">Ultima entrega: </span>
                  <span>{lastCompletedMission.title}</span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Bitacora en vivo */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wide text-[var(--color-ink-muted)] uppercase">
            Actividad en vivo ({agentLogs.length})
          </h3>
          {agentLogs.length === 0 ? (
            <p className="text-xs text-[var(--color-ink-muted)]">
              Aun no hay registros para este agente.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {agentLogs.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2 text-xs"
                >
                  <p className="leading-snug">{entry.message}</p>
                  <time className="mt-1 block text-[10px] text-[var(--color-ink-muted)]">
                    {new Date(entry.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Acciones de administracion del agente */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] px-4 py-3">
        <button
          type="button"
          onClick={() => onEdit(agent)}
          className="cursor-pointer rounded-xl border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--color-surface-muted)]"
        >
          Editar agente
        </button>

        {confirmDismiss ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleDismiss()}
              className="cursor-pointer rounded-xl bg-[var(--color-danger)] px-3 py-1.5 text-xs font-medium text-white"
            >
              Confirmar baja
            </button>
            <button
              type="button"
              onClick={() => setConfirmDismiss(false)}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] px-2.5 py-1.5 text-xs"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDismiss(true)}
            className="flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-surface-muted)]"
          >
            <CozyIcon name="trash" size={14} />
            <span>Dar de baja</span>
          </button>
        )}
      </div>
    </aside>
  );
}
