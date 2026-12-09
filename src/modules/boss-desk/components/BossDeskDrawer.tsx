import { useMemo, useState, type FormEvent } from 'react';
import { CozyIcon } from '../../../shared/icons/CozyIcon';
import type { BossTaskPriority } from '../../../shared/storage/db';
import { useAgentsStore } from '../../agents/agents.store';
import { useMissionsStore } from '../../missions/missions.store';
import { computeTeamOverview } from '../boss-desk.service';
import { useBossDeskStore } from '../boss-desk.store';

interface BossDeskDrawerProps {
  onClose: () => void;
  onOpenMissionBoard: () => void;
  onOpenHireModal: () => void;
}

type BossTab = 'command' | 'tasks' | 'notes';

export function BossDeskDrawer({
  onClose,
  onOpenMissionBoard,
  onOpenHireModal,
}: BossDeskDrawerProps) {
  const [tab, setTab] = useState<BossTab>('command');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<BossTaskPriority>('medium');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  const agents = useAgentsStore((state) => state.agents);
  const missions = useMissionsStore((state) => state.missions);
  const approveMission = useMissionsStore((state) => state.approveMission);
  const rejectMission = useMissionsStore((state) => state.rejectMission);

  const tasks = useBossDeskStore((state) => state.tasks);
  const notes = useBossDeskStore((state) => state.notes);
  const addTask = useBossDeskStore((state) => state.addTask);
  const toggleTask = useBossDeskStore((state) => state.toggleTask);
  const deleteTask = useBossDeskStore((state) => state.deleteTask);
  const addNote = useBossDeskStore((state) => state.addNote);
  const toggleNotePin = useBossDeskStore((state) => state.toggleNotePin);
  const deleteNote = useBossDeskStore((state) => state.deleteNote);

  const overview = useMemo(() => computeTeamOverview(agents, missions), [agents, missions]);
  const pendingMissions = useMemo(
    () => missions.filter((mission) => mission.status === 'waiting_approval'),
    [missions],
  );

  const handleAddTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!taskTitle.trim()) return;
    await addTask(taskTitle, taskPriority);
    setTaskTitle('');
  };

  const handleAddNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!noteTitle.trim() && !noteContent.trim()) return;
    await addNote(noteTitle, noteContent);
    setNoteTitle('');
    setNoteContent('');
  };

  return (
    <aside
      aria-label="Escritorio del Jefe"
      className="cozy-panel pointer-events-auto fixed top-20 right-4 bottom-24 z-30 flex w-[min(92vw,410px)] flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-accent)] text-[var(--color-accent-ink)]">
            <CozyIcon name="briefcase" size={16} />
          </span>
          <div>
            <h2 className="text-sm font-semibold leading-tight">Escritorio del Jefe</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Mando central, aprobaciones y pendientes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar escritorio del Jefe"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)]"
        >
          <CozyIcon name="close" size={16} />
        </button>
      </div>

      {/* Navegacion por pestanas */}
      <div className="grid grid-cols-3 gap-1 border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1.5">
        {(
          [
            { id: 'command', label: `Mando (${overview.pendingApprovalsCount})` },
            { id: 'tasks', label: `Tareas (${tasks.filter((t) => !t.completed).length})` },
            { id: 'notes', label: `Notas (${notes.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className="cursor-pointer rounded-xl px-2 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor:
                tab === item.id ? 'var(--color-surface-elevated)' : 'transparent',
              color: tab === item.id ? 'var(--color-ink)' : 'var(--color-ink-muted)',
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'command' && (
          <div className="space-y-4">
            {/* Resumen del equipo */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
                <p className="text-[11px] text-[var(--color-ink-muted)]">Trabajando</p>
                <p className="mt-0.5 text-lg font-semibold text-[var(--color-sage)]">
                  {overview.working + overview.planning}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
                <p className="text-[11px] text-[var(--color-ink-muted)]">Por aprobar</p>
                <p className="mt-0.5 text-lg font-semibold text-[var(--color-amber)]">
                  {overview.pendingApprovalsCount}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
                <p className="text-[11px] text-[var(--color-ink-muted)]">En zona de cafe</p>
                <p className="mt-0.5 text-lg font-semibold">{overview.idle}</p>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
                <p className="text-[11px] text-[var(--color-ink-muted)]">Puestos libres</p>
                <p className="mt-0.5 text-lg font-semibold">{overview.availableSlots}</p>
              </div>
            </div>

            {/* Acciones rapidas de mando */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onOpenMissionBoard}
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3 py-2 text-xs font-medium text-[var(--color-accent-ink)]"
              >
                <CozyIcon name="send" size={14} />
                <span>Lanzar mision</span>
              </button>
              {overview.availableSlots > 0 && (
                <button
                  type="button"
                  onClick={onOpenHireModal}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs font-medium hover:bg-[var(--color-surface-muted)]"
                >
                  <CozyIcon name="userPlus" size={14} />
                  <span>Contratar</span>
                </button>
              )}
            </div>

            {/* Bandeja de aprobaciones */}
            <section className="space-y-2">
              <h3 className="text-xs font-semibold tracking-wide text-[var(--color-ink-muted)] uppercase">
                Bandeja de aprobaciones
              </h3>
              {pendingMissions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--color-border)] p-3 text-xs text-[var(--color-ink-muted)]">
                  Todo al dia, Jefe. No hay entregas esperando tu visto bueno.
                </p>
              ) : (
                <ul className="space-y-2">
                  {pendingMissions.map((mission) => {
                    const agent = agents.find((a) => a.id === mission.assignedAgentId);
                    return (
                      <li
                        key={mission.id}
                        className="space-y-2 rounded-xl border border-[var(--color-amber)] bg-[var(--color-surface-elevated)] p-3"
                      >
                        <div>
                          <p className="text-xs font-semibold">{mission.title}</p>
                          <p className="text-[11px] text-[var(--color-ink-muted)]">
                            Entregado por {agent?.name ?? 'Agente'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void approveMission(mission.id)}
                            className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[var(--color-sage)] px-2.5 py-1.5 text-xs font-medium text-white"
                          >
                            <CozyIcon name="check" size={14} />
                            <span>Aprobar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void rejectMission(mission.id, 'Ajustar detalles solicitados.')
                            }
                            className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--color-danger)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-danger)]"
                          >
                            <CozyIcon name="alert" size={14} />
                            <span>Pedir cambios</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}

        {tab === 'tasks' && (
          <div className="space-y-4">
            <form onSubmit={handleAddTask} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Nuevo pendiente personal..."
                  value={taskTitle}
                  onChange={(event) => setTaskTitle(event.target.value)}
                  className="cozy-input flex-1"
                />
                <select
                  aria-label="Prioridad"
                  value={taskPriority}
                  onChange={(event) => setTaskPriority(event.target.value as BossTaskPriority)}
                  className="cozy-input w-24"
                >
                  <option value="high">Alta</option>
                  <option value="medium">Media</option>
                  <option value="low">Baja</option>
                </select>
              </div>
              <button
                type="submit"
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3 py-2 text-xs font-medium text-[var(--color-accent-ink)]"
              >
                <CozyIcon name="plus" size={14} />
                <span>Agregar pendiente</span>
              </button>
            </form>

            <ul className="space-y-1.5">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2"
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => void toggleTask(task.id)}
                    />
                    <span className={task.completed ? 'line-through opacity-60' : ''}>
                      {task.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void deleteTask(task.id)}
                    aria-label={`Eliminar tarea ${task.title}`}
                    className="cursor-pointer text-[var(--color-ink-muted)] hover:text-[var(--color-danger)]"
                  >
                    <CozyIcon name="trash" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'notes' && (
          <div className="space-y-4">
            <form onSubmit={handleAddNote} className="space-y-2">
              <input
                type="text"
                placeholder="Titulo de nota..."
                value={noteTitle}
                onChange={(event) => setNoteTitle(event.target.value)}
                className="cozy-input"
              />
              <textarea
                rows={3}
                placeholder="Ideas, acuerdos o recordatorios del Jefe..."
                value={noteContent}
                onChange={(event) => setNoteContent(event.target.value)}
                className="cozy-input resize-none"
              />
              <button
                type="submit"
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3 py-2 text-xs font-medium text-[var(--color-accent-ink)]"
              >
                <CozyIcon name="plus" size={14} />
                <span>Guardar nota</span>
              </button>
            </form>

            <ul className="space-y-2">
              {notes.map((note) => (
                <li
                  key={note.id}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold">{note.title}</p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void toggleNotePin(note.id)}
                        className="cursor-pointer text-[11px] font-medium text-[var(--color-accent)]"
                      >
                        {note.pinned ? 'Fijada' : 'Fijar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteNote(note.id)}
                        aria-label={`Eliminar nota ${note.title}`}
                        className="cursor-pointer text-[var(--color-ink-muted)] hover:text-[var(--color-danger)]"
                      >
                        <CozyIcon name="trash" size={14} />
                      </button>
                    </div>
                  </div>
                  {note.content && (
                    <p className="mt-1 whitespace-pre-wrap text-xs text-[var(--color-ink-muted)]">
                      {note.content}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
