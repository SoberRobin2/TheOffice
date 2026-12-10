import { CozyIcon } from '../../../shared/icons/CozyIcon';
import {
  getSystemColorScheme,
  type ColorSchemePreference,
  type ResolvedColorScheme,
} from '../../../shared/theme/color-scheme.service';
import { CozyModalDialog } from '../../../shared/ui/CozyModalDialog';
import {
  OFFICE_BIOMES,
  type OfficeBiomeId,
} from '../../office-scene/biomes/biome.types';

interface SceneSettingsModalProps {
  open: boolean;
  activeBiome: OfficeBiomeId;
  colorPreference: ColorSchemePreference;
  resolvedScheme: ResolvedColorScheme;
  onSelectBiome: (biome: OfficeBiomeId) => void;
  onSelectColorPreference: (preference: ColorSchemePreference) => void;
  onClose: () => void;
}

const BIOME_SWATCHES: Readonly<Record<OfficeBiomeId, readonly [string, string, string]>> = {
  garden: ['#7FA36B', '#CFA272', '#72B2D4'],
  leonida_keys: ['#2ECECA', '#F7EBD3', '#F06C5B'],
};

export function SceneSettingsModal({
  open,
  activeBiome,
  colorPreference,
  resolvedScheme,
  onSelectBiome,
  onSelectColorPreference,
  onClose,
}: SceneSettingsModalProps) {
  const systemNow = getSystemColorScheme() === 'dark' ? 'Noche' : 'Dia';

  return (
    <CozyModalDialog
      open={open}
      title="Configuracion del escenario"
      subtitle="Elige el entorno exterior de tu oficina y el modo de iluminacion. Tu seleccion se guarda automaticamente."
      onClose={onClose}
    >
      <div className="space-y-5">
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-semibold tracking-wide text-[var(--color-ink-muted)] uppercase">
            Entorno exterior 3D
          </legend>

          <div className="space-y-2.5">
            {OFFICE_BIOMES.map((biome) => {
              const isSelected = activeBiome === biome.id;
              const swatches = BIOME_SWATCHES[biome.id];

              return (
                <button
                  key={biome.id}
                  type="button"
                  onClick={() => onSelectBiome(biome.id)}
                  aria-pressed={isSelected}
                  className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors"
                  style={{
                    borderColor: isSelected ? 'var(--color-accent)' : 'var(--color-border)',
                    backgroundColor: isSelected
                      ? 'var(--color-surface-elevated)'
                      : 'var(--color-surface-muted)',
                  }}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1" aria-hidden="true">
                        {swatches.map((hex, idx) => (
                          <span
                            key={idx}
                            className="h-3 w-3 rounded-full border border-black/10"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <span className="text-sm font-semibold">{biome.label}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      {biome.subtitle}
                    </p>
                  </div>

                  <span
                    className="mt-0.5 shrink-0"
                    style={{
                      color: isSelected ? 'var(--color-accent)' : 'var(--color-ink-muted)',
                    }}
                  >
                    <CozyIcon name={isSelected ? 'checkCircle' : 'eye'} size={18} />
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold tracking-wide text-[var(--color-ink-muted)] uppercase">
            Iluminacion y ciclo horario
          </legend>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'system', label: `Sistema (${systemNow})`, icon: 'sparkles' },
                { id: 'light', label: 'Dia', icon: 'sun' },
                { id: 'dark', label: 'Noche', icon: 'moon' },
              ] as const
            ).map((opt) => {
              const active = colorPreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectColorPreference(opt.id)}
                  aria-pressed={active}
                  className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? 'var(--color-accent)' : 'var(--color-border)',
                    backgroundColor: active
                      ? 'var(--color-surface-elevated)'
                      : 'var(--color-surface-muted)',
                  }}
                >
                  <CozyIcon name={opt.icon} size={16} />
                  <span className="text-center leading-tight">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-[var(--color-ink-muted)]">
            Vista actual renderizada: <strong>{resolvedScheme === 'dark' ? 'Noche' : 'Dia'}</strong>.
          </p>
        </fieldset>
      </div>
    </CozyModalDialog>
  );
}
