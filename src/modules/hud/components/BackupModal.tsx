import { useRef, useState, type ChangeEvent } from 'react';
import { CozyIcon } from '../../../shared/icons/CozyIcon';
import { exportOfficeBackup, importOfficeBackup } from '../../../shared/storage/backup.service';
import { CozyModalDialog } from '../../../shared/ui/CozyModalDialog';
import { useAgentsStore } from '../../agents/agents.store';
import { useBossDeskStore } from '../../boss-desk/boss-desk.store';
import { localMissionRunner } from '../../missions/local-runner.service';
import { useMissionsStore } from '../../missions/missions.store';
import { useQuotesStore } from '../../quotes/quotes.store';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
}

export function BackupModal({ open, onClose }: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const reloadAgents = useAgentsStore((state) => state.reloadFromDb);
  const hydrateMissions = useMissionsStore((state) => state.hydrate);
  const hydrateBossDesk = useBossDeskStore((state) => state.hydrate);
  const hydrateQuotes = useQuotesStore((state) => state.hydrate);

  const handleExport = async () => {
    setFeedback(null);
    try {
      const payload = await exportOfficeBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `theoffice-backup-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setFeedback({
        kind: 'ok',
        text: `Respaldo descargado (${payload.data.agents.length} agentes, ${payload.data.missions.length} misiones).`,
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        text: error instanceof Error ? error.message : 'No se pudo exportar el respaldo.',
      });
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setFeedback(null);
    try {
      const rawText = await file.text();
      localMissionRunner.cancelAll();
      const restored = await importOfficeBackup(rawText);
      await reloadAgents();
      await Promise.all([hydrateMissions(), hydrateBossDesk(), hydrateQuotes()]);
      setFeedback({
        kind: 'ok',
        text: `Oficina restaurada (${restored.data.agents.length} agentes, ${restored.data.missions.length} misiones).`,
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Archivo de respaldo invalido.',
      });
    }
  };

  return (
    <CozyModalDialog
      open={open}
      title="Respaldo local de TheOffice"
      subtitle="Exporta o restaura tus agentes, misiones, logs, tareas y notas en formato JSON."
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 text-left transition-colors hover:border-[var(--color-accent)]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-surface-muted)] text-[var(--color-accent)]">
              <CozyIcon name="download" size={18} />
            </span>
            <span className="text-sm font-semibold">Exportar JSON</span>
            <span className="text-xs text-[var(--color-ink-muted)]">
              Guarda una copia completa de tu oficina local.
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 text-left transition-colors hover:border-[var(--color-accent)]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-surface-muted)] text-[var(--color-sage)]">
              <CozyIcon name="upload" size={18} />
            </span>
            <span className="text-sm font-semibold">Importar JSON</span>
            <span className="text-xs text-[var(--color-ink-muted)]">
              Valida integridad antes de restaurar la base local.
            </span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="hidden"
        />

        {feedback && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
            style={{
              borderColor: feedback.kind === 'ok' ? 'var(--color-sage)' : 'var(--color-danger)',
              color: feedback.kind === 'ok' ? 'var(--color-sage)' : 'var(--color-danger)',
            }}
          >
            <CozyIcon name={feedback.kind === 'ok' ? 'checkCircle' : 'alert'} size={15} />
            <span>{feedback.text}</span>
          </p>
        )}
      </div>
    </CozyModalDialog>
  );
}
