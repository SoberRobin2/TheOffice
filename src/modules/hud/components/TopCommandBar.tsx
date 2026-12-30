import { CozyIcon } from '../../../shared/icons/CozyIcon';
import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';
import type { TeamOverviewMetrics } from '../../boss-desk/boss-desk.service';
import type { BridgeConnectionStatus } from '../../bridge/bridge.types';
import { OFFICE_BIOMES, type OfficeBiomeId } from '../../office-scene/biomes/biome.types';

interface TopCommandBarProps {
  overview: TeamOverviewMetrics;
  resolvedScheme: ResolvedColorScheme;
  activeBiome: OfficeBiomeId;
  bridgeStatus: BridgeConnectionStatus;
  bridgeAxaMode: 'dry-run' | 'live' | null;
  isFocused: boolean;
  onToggleTheme: () => void;
  onReconnectBridge: () => void;
  onFocusOverview: () => void;
  onFocusBossDesk: () => void;
  onOpenQuoteDrawer: () => void;
  onOpenHireModal: () => void;
  onOpenBackupModal: () => void;
  onOpenSettingsModal: () => void;
}

export function TopCommandBar({
  overview,
  resolvedScheme,
  activeBiome,
  bridgeStatus,
  bridgeAxaMode,
  isFocused,
  onToggleTheme,
  onReconnectBridge,
  onFocusOverview,
  onFocusBossDesk,
  onOpenQuoteDrawer,
  onOpenHireModal,
  onOpenBackupModal,
  onOpenSettingsModal,
}: TopCommandBarProps) {
  const isDark = resolvedScheme === 'dark';
  const biomeLabel =
    OFFICE_BIOMES.find((item) => item.id === activeBiome)?.label ?? 'Jardin Boutique';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="cozy-panel pointer-events-auto flex items-center gap-2.5 px-3.5 py-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-accent)] text-[var(--color-accent-ink)]">
            <CozyIcon name="briefcase" size={17} />
          </span>
          <div>
            <h1 className="text-sm font-semibold leading-tight">TheOffice</h1>
            <p className="text-[11px] text-[var(--color-ink-muted)]">
              {overview.totalAgents}/6 agentes · {biomeLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReconnectBridge}
          title="Estado de conexion con TheOffice Bridge (127.0.0.1:4173)"
          className="cozy-panel pointer-events-auto flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium hover:border-[var(--color-accent)]"
          style={{
            color:
              bridgeStatus === 'connected' ? 'var(--color-sage)' : 'var(--color-ink-muted)',
          }}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor:
                bridgeStatus === 'connected'
                  ? 'var(--color-sage)'
                  : bridgeStatus === 'connecting'
                    ? 'var(--color-amber)'
                    : 'var(--color-ink-muted)',
            }}
          />
          <span className="hidden md:inline">
            {bridgeStatus === 'connected'
              ? `Bridge AXA: Activo${bridgeAxaMode ? ` (${bridgeAxaMode})` : ''}`
              : bridgeStatus === 'connecting'
                ? 'Bridge...'
                : 'Modo Local'}
          </span>
        </button>

        {overview.pendingApprovalsCount > 0 && (
          <button
            type="button"
            onClick={onFocusBossDesk}
            className="cozy-panel pointer-events-auto flex cursor-pointer items-center gap-2 border-[var(--color-amber)] px-3 py-2 text-xs font-semibold text-[var(--color-amber)]"
          >
            <CozyIcon name="shieldCheck" size={15} />
            <span>{overview.pendingApprovalsCount} por aprobar</span>
          </button>
        )}
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        {isFocused && (
          <button
            type="button"
            onClick={onFocusOverview}
            className="cozy-panel flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium hover:border-[var(--color-accent)]"
          >
            <CozyIcon name="grid" size={15} />
            <span className="hidden sm:inline">Vista general</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenQuoteDrawer}
          aria-label="Abrir oficina de cotizaciones"
          className="cozy-panel flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium hover:border-[var(--color-accent)]"
        >
          <CozyIcon name="fileText" size={15} />
          <span className="hidden sm:inline">Cotizaciones</span>
          <kbd className="hidden rounded bg-black/10 px-1 text-[10px] md:inline">Q</kbd>
        </button>

        {overview.availableSlots > 0 && (
          <button
            type="button"
            onClick={onOpenHireModal}
            className="cozy-panel flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium hover:border-[var(--color-accent)]"
          >
            <CozyIcon name="userPlus" size={15} />
            <span className="hidden sm:inline">Contratar</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettingsModal}
          aria-label="Abrir configuracion de escenario"
          className="cozy-panel flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium hover:border-[var(--color-accent)]"
        >
          <CozyIcon name="settings" size={15} />
          <span className="hidden md:inline">Escenario</span>
        </button>

        <button
          type="button"
          onClick={onOpenBackupModal}
          aria-label="Abrir respaldo local JSON"
          className="cozy-panel flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium hover:border-[var(--color-accent)]"
        >
          <CozyIcon name="download" size={15} />
          <span className="hidden md:inline">Respaldo</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Cambiar a modo dia' : 'Cambiar a modo noche'}
          className="cozy-panel flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium hover:border-[var(--color-accent)]"
        >
          <CozyIcon name={isDark ? 'sun' : 'moon'} size={15} />
          <span className="hidden sm:inline">{isDark ? 'Dia' : 'Noche'}</span>
        </button>
      </div>
    </header>
  );
}
