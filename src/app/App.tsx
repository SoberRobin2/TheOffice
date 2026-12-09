import { useEffect } from 'react';
import { useAgentsStore } from '../modules/agents/agents.store';
import { useBossDeskStore } from '../modules/boss-desk/boss-desk.store';
import { useMissionsStore } from '../modules/missions/missions.store';
import { OfficeCanvas3D } from '../modules/office-scene/components/OfficeCanvas3D';
import { useSceneStore } from '../modules/office-scene/scene.store';
import { CozyIcon } from '../shared/icons/CozyIcon';
import { useColorScheme } from '../shared/theme/useColorScheme';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

export function App() {
  const { resolved, toggle } = useColorScheme();
  const hydrateAgents = useAgentsStore((state) => state.hydrate);
  const hydrateMissions = useMissionsStore((state) => state.hydrate);
  const hydrateBossDesk = useBossDeskStore((state) => state.hydrate);

  const agents = useAgentsStore((state) => state.agents);
  const activeTarget = useSceneStore((state) => state.activeTarget);
  const hoveredLabel = useSceneStore((state) => state.hoveredLabel);
  const focusOverview = useSceneStore((state) => state.focusOverview);

  useEffect(() => {
    void Promise.all([hydrateAgents(), hydrateMissions(), hydrateBossDesk()]);
  }, [hydrateAgents, hydrateMissions, hydrateBossDesk]);

  const isDark = resolved === 'dark';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--color-bg)] text-[var(--color-ink)]">
      {/* Lienzo 3D Cozy Low-Poly a pantalla completa */}
      <WebGLErrorBoundary>
        <OfficeCanvas3D resolvedScheme={resolved} />
      </WebGLErrorBoundary>

      {/* Barra superior minima del Incremento 3 (el HUD completo llega en Incremento 4) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between p-4">
        <div className="cozy-panel pointer-events-auto flex items-center gap-3 px-3.5 py-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-accent)] text-[var(--color-accent-ink)]">
            <CozyIcon name="briefcase" size={17} />
          </span>
          <div>
            <h1 className="text-sm font-semibold leading-tight">TheOffice</h1>
            <p className="text-xs text-[var(--color-ink-muted)]">
              {agents.length}/6 agentes en oficina
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {activeTarget.type !== 'overview' && (
            <button
              type="button"
              onClick={focusOverview}
              className="cozy-panel flex cursor-pointer items-center gap-2 px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--color-accent)]"
            >
              <CozyIcon name="grid" size={16} />
              <span>Vista general</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggle}
            aria-label={isDark ? 'Cambiar a modo dia' : 'Cambiar a modo noche'}
            className="cozy-panel flex cursor-pointer items-center gap-2 px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--color-accent)]"
          >
            <CozyIcon name={isDark ? 'sun' : 'moon'} size={16} />
            <span>{isDark ? 'Dia' : 'Noche'}</span>
          </button>
        </div>
      </header>

      {/* Indicador discreto de objeto 3D bajo el cursor */}
      {hoveredLabel && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-20 -translate-x-1/2">
          <div className="cozy-panel px-4 py-1.5 text-xs font-medium text-[var(--color-ink)]">
            {hoveredLabel}
          </div>
        </div>
      )}
    </div>
  );
}
