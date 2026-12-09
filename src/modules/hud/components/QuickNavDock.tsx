import { CozyIcon } from '../../../shared/icons/CozyIcon';
import type { AgentRecord } from '../../../shared/storage/db';
import { MAX_AGENTS } from '../../agents/agents.types';
import type { SceneFocusTarget } from '../../office-scene/scene.store';

interface QuickNavDockProps {
  agents: readonly AgentRecord[];
  activeTarget: SceneFocusTarget;
  onFocusBossDesk: () => void;
  onFocusMissionWall: () => void;
  onFocusCoffeeLounge: () => void;
  onFocusAgent: (agentId: string, slotIndex: number) => void;
  onOpenHireSlot: (slotIndex: number) => void;
}

export function QuickNavDock({
  agents,
  activeTarget,
  onFocusBossDesk,
  onFocusMissionWall,
  onFocusCoffeeLounge,
  onFocusAgent,
  onOpenHireSlot,
}: QuickNavDockProps) {
  const bySlot = new Map(agents.map((agent) => [agent.slotIndex, agent]));

  return (
    <nav
      aria-label="Navegacion rapida de la oficina"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4"
    >
      <div className="cozy-panel pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto px-2.5 py-2">
        <button
          type="button"
          onClick={onFocusBossDesk}
          aria-pressed={activeTarget.type === 'boss_desk'}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor:
              activeTarget.type === 'boss_desk'
                ? 'var(--color-accent)'
                : 'var(--color-surface-muted)',
            color:
              activeTarget.type === 'boss_desk'
                ? 'var(--color-accent-ink)'
                : 'var(--color-ink)',
          }}
        >
          <CozyIcon name="briefcase" size={14} />
          <span>Jefe</span>
          <kbd className="hidden rounded bg-black/10 px-1 text-[10px] sm:inline">H</kbd>
        </button>

        <button
          type="button"
          onClick={onFocusMissionWall}
          aria-pressed={activeTarget.type === 'mission_wall'}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor:
              activeTarget.type === 'mission_wall'
                ? 'var(--color-accent)'
                : 'var(--color-surface-muted)',
            color:
              activeTarget.type === 'mission_wall'
                ? 'var(--color-accent-ink)'
                : 'var(--color-ink)',
          }}
        >
          <CozyIcon name="clipboard" size={14} />
          <span>Pizarra</span>
          <kbd className="hidden rounded bg-black/10 px-1 text-[10px] sm:inline">M</kbd>
        </button>

        <button
          type="button"
          onClick={onFocusCoffeeLounge}
          aria-pressed={activeTarget.type === 'coffee_lounge'}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor:
              activeTarget.type === 'coffee_lounge'
                ? 'var(--color-accent)'
                : 'var(--color-surface-muted)',
            color:
              activeTarget.type === 'coffee_lounge'
                ? 'var(--color-accent-ink)'
                : 'var(--color-ink)',
          }}
        >
          <CozyIcon name="coffee" size={14} />
          <span className="hidden sm:inline">Cafe</span>
        </button>

        <span aria-hidden="true" className="mx-1 h-5 w-px bg-[var(--color-border)]" />

        {Array.from({ length: MAX_AGENTS }, (_, slotIndex) => {
          const agent = bySlot.get(slotIndex);
          const isSelected =
            activeTarget.type === 'agent' && activeTarget.slotIndex === slotIndex;

          if (!agent) {
            return (
              <button
                key={slotIndex}
                type="button"
                onClick={() => onOpenHireSlot(slotIndex)}
                aria-label={`Contratar agente en escritorio ${slotIndex + 1}`}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
              >
                <CozyIcon name="plus" size={14} />
              </button>
            );
          }

          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => onFocusAgent(agent.id, slotIndex)}
              aria-pressed={isSelected}
              aria-label={`Inspeccionar a ${agent.name} en escritorio ${slotIndex + 1}`}
              className="relative flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors"
              style={{
                borderColor: isSelected ? agent.accentColor : 'var(--color-border)',
                backgroundColor: isSelected
                  ? 'var(--color-surface-elevated)'
                  : 'var(--color-surface-muted)',
              }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: agent.accentColor }}
              />
              <span className="max-w-20 truncate">{agent.name}</span>
              {agent.status === 'waiting_approval' && (
                <span
                  aria-label="Esperando aprobacion"
                  className="h-2 w-2 rounded-full bg-[var(--color-amber)]"
                />
              )}
              {agent.status === 'error' && (
                <span
                  aria-label="Requiere ajustes"
                  className="h-2 w-2 rounded-full bg-[var(--color-danger)]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
