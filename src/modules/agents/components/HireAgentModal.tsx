import { useEffect, useState, type FormEvent } from 'react';
import { CozyIcon } from '../../../shared/icons/CozyIcon';
import type { AgentRecord } from '../../../shared/storage/db';
import { CozyModalDialog } from '../../../shared/ui/CozyModalDialog';
import { useAgentsStore } from '../agents.store';
import { AGENT_COZY_PALETTE } from '../agents.types';

interface HireAgentModalProps {
  open: boolean;
  preferredSlotIndex?: number;
  editingAgent?: AgentRecord | null;
  onClose: () => void;
  onSaved?: (agent: AgentRecord) => void;
}

export function HireAgentModal({
  open,
  preferredSlotIndex,
  editingAgent = null,
  onClose,
  onSaved,
}: HireAgentModalProps) {
  const hireAgent = useAgentsStore((state) => state.hireAgent);
  const updateAgent = useAgentsStore((state) => state.updateAgent);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [accentColor, setAccentColor] = useState<string>(AGENT_COZY_PALETTE[0].hex);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (editingAgent) {
      setName(editingAgent.name);
      setRole(editingAgent.role);
      setSpecialty(editingAgent.specialty);
      setAccentColor(editingAgent.accentColor);
    } else {
      setName('');
      setRole('');
      setSpecialty('');
      const colorIdx = (preferredSlotIndex ?? 0) % AGENT_COZY_PALETTE.length;
      setAccentColor(AGENT_COZY_PALETTE[colorIdx]!.hex);
    }
  }, [open, editingAgent, preferredSlotIndex]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const saved = editingAgent
        ? await updateAgent(editingAgent.id, { name, role, specialty, accentColor })
        : await hireAgent({
            name,
            role,
            specialty,
            accentColor,
            preferredSlotIndex,
            sourceMode: 'local',
          });
      onSaved?.(saved);
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo guardar el agente.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle = editingAgent
    ? `Editar a ${editingAgent.name}`
    : preferredSlotIndex !== undefined
      ? `Contratar agente — Escritorio ${preferredSlotIndex + 1}`
      : 'Contratar nuevo agente';

  return (
    <CozyModalDialog
      open={open}
      title={modalTitle}
      subtitle="Aparecera inmediatamente en su escritorio dentro de la oficina 3D."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="agent-name" className="mb-1 block text-xs font-medium">
            Nombre del agente
          </label>
          <input
            id="agent-name"
            type="text"
            required
            autoFocus
            placeholder="Ej. Atlas, Aria, Kai"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="cozy-input"
          />
          <p className="cozy-field-error">Ingresa un nombre para el agente.</p>
        </div>

        <div>
          <label htmlFor="agent-role" className="mb-1 block text-xs font-medium">
            Rol principal
          </label>
          <input
            id="agent-role"
            type="text"
            required
            placeholder="Ej. Arquitecto, Investigador, QA, Programador"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            className="cozy-input"
          />
          <p className="cozy-field-error">Define el rol principal del agente.</p>
        </div>

        <div>
          <label htmlFor="agent-specialty" className="mb-1 block text-xs font-medium">
            Especialidad / enfoque
          </label>
          <input
            id="agent-specialty"
            type="text"
            placeholder="Ej. Revision de codigo, investigacion web, reportes"
            value={specialty}
            onChange={(event) => setSpecialty(event.target.value)}
            className="cozy-input"
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-medium">Color de vestimenta y escritorio</legend>
          <div className="flex flex-wrap gap-2">
            {AGENT_COZY_PALETTE.map((swatch) => {
              const selected = accentColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => setAccentColor(swatch.hex)}
                  aria-label={`Color ${swatch.label}`}
                  aria-pressed={selected}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs transition-colors"
                  style={{
                    borderColor: selected ? swatch.hex : 'var(--color-border)',
                    backgroundColor: selected
                      ? 'var(--color-surface-muted)'
                      : 'var(--color-surface-elevated)',
                  }}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <span>{swatch.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2 text-xs text-[var(--color-ink-muted)]">
          Modo de ejecucion: <strong className="text-[var(--color-ink)]">Local (Fase 1)</strong>.
          Listo para vincular al Puente Bridge o API Keys en Fase 2.
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[var(--color-danger)] px-3 py-2 text-xs text-[var(--color-danger)]"
          >
            <CozyIcon name="alert" size={15} />
            <span>{errorMsg}</span>
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-[var(--color-border)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--color-surface-muted)]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-4 py-2 text-xs font-medium text-[var(--color-accent-ink)] disabled:opacity-60"
          >
            <CozyIcon name={editingAgent ? 'check' : 'userPlus'} size={15} />
            <span>{editingAgent ? 'Guardar cambios' : 'Contratar agente'}</span>
          </button>
        </div>
      </form>
    </CozyModalDialog>
  );
}
