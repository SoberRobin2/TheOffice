import { useEffect, useState, type FormEvent } from 'react';
import { CozyIcon } from '../../../shared/icons/CozyIcon';
import type { MissionLifecycleStatus } from '../../../shared/storage/db';
import { useAgentsStore } from '../../agents/agents.store';
import { useMissionsStore } from '../missions.store';

interface MissionBoardDrawerProps {
  preselectedAgentId?: string | null;
  onClose: () => void;
  onFocusAgent: (agentId: string, slotIndex: number) => void;
}

const MISSION_STATUS_LABEL: Record<MissionLifecycleStatus, { label: string; colorVar: string }> = {
  queued: { label: 'En cola', colorVar: 'var(--color-ink-muted)' },
  planning: { label: 'Planeando', colorVar: 'var(--color-sky)' },
  in_progress: { label: 'En progreso', colorVar: 'var(--color-sage)' },
  waiting_approval: { label: 'Por aprobar', colorVar: 'var(--color-amber)' },
  completed: { label: 'Completada', colorVar: 'var(--color-sage)' },
  error: { label: 'Requiere ajustes', colorVar: 'var(--color-danger)' },
};

const QUICK_TEMPLATES = [
  {
    label: 'Auditoria tecnica',
    title: 'Auditoria de modulo core',
    objective: 'Analizar calidad, riesgos y pruebas unitarias.',
    steps: 'Revisar contratos\nEvaluar cobertura TDD\nRedactar resumen ejecutivo',
  },
  {
    label: 'Investigacion',
    title: 'Comparativa de alternativas',
    objective: 'Reunir opciones viables y recomendar la mejor ruta.',
    steps: 'Recopilar referencias\nEvaluar pros y contras\nPreparar recomendacion',
  },
] as const;

export function MissionBoardDrawer({
  preselectedAgentId = null,
  onClose,
  onFocusAgent,
}: MissionBoardDrawerProps) {
  const agents = useAgentsStore((state) => state.agents);
  const missions = useMissionsStore((state) => state.missions);
  const createAndLaunchMission = useMissionsStore((state) => state.createAndLaunchMission);
  const approveMission = useMissionsStore((state) => state.approveMission);
  const retryMission = useMissionsStore((state) => state.retryMission);

  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [assignedAgentId, setAssignedAgentId] = useState(
    preselectedAgentId ?? agents[0]?.id ?? '',
  );
  const [stepsText, setStepsText] = useState(
    'Analizar requerimiento\nEjecutar entrega\nVerificar resultado',
  );
  const [requiresApproval, setRequiresApproval] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedAgentId && agents.some((agent) => agent.id === preselectedAgentId)) {
      setAssignedAgentId(preselectedAgentId);
      return;
    }
    const stillExists = agents.some((agent) => agent.id === assignedAgentId);
    if (!stillExists) {
      setAssignedAgentId(agents[0]?.id ?? '');
    }
  }, [preselectedAgentId, assignedAgentId, agents]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    try {
      const stepLabels = stepsText.split('\n').map((line) => line.trim());
      await createAndLaunchMission({
        title,
        objective,
        assignedAgentId,
        requiresApproval,
        stepLabels,
      });
      setTitle('');
      setObjective('');
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo lanzar la mision.');
    }
  };

  return (
    <aside
      aria-label="Pizarra de Misiones"
      className="cozy-panel pointer-events-auto fixed top-20 right-4 bottom-24 z-30 flex w-[min(92vw,400px)] flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-surface-muted)] text-[var(--color-accent)]">
            <CozyIcon name="clipboard" size={17} />
          </span>
          <div>
            <h2 className="text-sm font-semibold leading-tight">Pizarra de Misiones</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Asigna trabajo y observa a tus agentes en 3D
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar pizarra de misiones"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)]"
        >
          <CozyIcon name="close" size={16} />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">Lanzar nueva mision</span>
            <div className="flex gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setTitle(tpl.title);
                    setObjective(tpl.objective);
                    setStepsText(tpl.steps);
                  }}
                  className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[11px] text-[var(--color-ink-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)]"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="mission-title" className="mb-1 block text-xs font-medium">
              Titulo
            </label>
            <input
              id="mission-title"
              type="text"
              required
              placeholder="Ej. Disenar propuesta de arquitectura"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="cozy-input"
            />
            <p className="cozy-field-error">Escribe un titulo para la mision.</p>
          </div>

          <div>
            <label htmlFor="mission-agent" className="mb-1 block text-xs font-medium">
              Agente asignado
            </label>
            <select
              id="mission-agent"
              required
              disabled={agents.length === 0}
              value={assignedAgentId}
              onChange={(event) => setAssignedAgentId(event.target.value)}
              className="cozy-input"
            >
              {agents.length === 0 ? (
                <option value="">Contrata al menos un agente primero</option>
              ) : (
                agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name} — {agent.role} (Escritorio {agent.slotIndex + 1})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="mission-steps" className="mb-1 block text-xs font-medium">
              Pasos a ejecutar (uno por linea)
            </label>
            <textarea
              id="mission-steps"
              rows={3}
              required
              value={stepsText}
              onChange={(event) => setStepsText(event.target.value)}
              className="cozy-input resize-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={requiresApproval}
              onChange={(event) => setRequiresApproval(event.target.checked)}
            />
            <span>Pedir mi aprobacion antes de cerrar la entrega</span>
          </label>

          {errorMsg && (
            <p role="alert" className="text-xs text-[var(--color-danger)]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={agents.length === 0}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-2 text-xs font-medium text-[var(--color-accent-ink)] disabled:opacity-50"
          >
            <CozyIcon name="send" size={15} />
            <span>Enviar agente a trabajar</span>
          </button>
        </form>

        <section className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wide text-[var(--color-ink-muted)] uppercase">
            Historial de misiones ({missions.length})
          </h3>
          {missions.length === 0 ? (
            <p className="text-xs text-[var(--color-ink-muted)]">
              Lanza tu primera mision para ver caminar a tu agente hacia la pizarra y su escritorio.
            </p>
          ) : (
            <ul className="space-y-2">
              {missions.map((mission) => {
                const agent = agents.find((a) => a.id === mission.assignedAgentId);
                const statusInfo = MISSION_STATUS_LABEL[mission.status];
                const completedCount = mission.steps.filter((s) => s.completed).length;

                return (
                  <li
                    key={mission.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold">{mission.title}</p>
                      <span
                        className="shrink-0 text-[11px] font-medium"
                        style={{ color: statusInfo.colorVar }}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
                      <span>
                        {agent ? agent.name : 'Agente retirado'} · {completedCount}/
                        {mission.steps.length} pasos
                      </span>
                      {agent && (
                        <button
                          type="button"
                          onClick={() => onFocusAgent(agent.id, agent.slotIndex)}
                          className="cursor-pointer font-medium text-[var(--color-accent)] hover:underline"
                        >
                          Ver agente
                        </button>
                      )}
                    </div>

                    {mission.status === 'waiting_approval' && (
                      <button
                        type="button"
                        onClick={() => void approveMission(mission.id)}
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--color-sage)] px-2.5 py-1.5 text-xs font-medium text-white"
                      >
                        <CozyIcon name="check" size={14} />
                        <span>Aprobar entrega</span>
                      </button>
                    )}

                    {mission.status === 'error' && (
                      <button
                        type="button"
                        onClick={() => void retryMission(mission.id)}
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--color-accent)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-accent)]"
                      >
                        <CozyIcon name="refresh" size={14} />
                        <span>Reintentar</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
}
