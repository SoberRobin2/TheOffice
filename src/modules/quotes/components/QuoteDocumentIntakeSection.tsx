import { useEffect, useState, type ChangeEvent } from 'react';
import { CozyIcon } from '../../../shared/icons/CozyIcon';
import {
  extractVehicleDataFromText,
  extractVehicleDataWithGemini,
  getStoredGeminiApiKey,
  saveStoredGeminiApiKey,
  type DocumentExtractionResult,
} from '../document-intake.service';
import { DOCUMENT_KIND_LABELS, type DocumentKind } from '../quotes.types';

interface QuoteDocumentIntakeSectionProps {
  documentKind: DocumentKind;
  rawText: string;
  onDocumentKindChange: (kind: DocumentKind) => void;
  onRawTextChange: (text: string) => void;
  onDocumentNameChange: (name: string) => void;
  onExtracted: (result: DocumentExtractionResult) => void;
}

export function QuoteDocumentIntakeSection({
  documentKind,
  rawText,
  onDocumentKindChange,
  onRawTextChange,
  onDocumentNameChange,
  onExtracted,
}: QuoteDocumentIntakeSectionProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const [apiKey, setApiKey] = useState(() => getStoredGeminiApiKey());
  const [extracting, setExtracting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setStatusMsg(null);
    onDocumentNameChange(file?.name ?? '');

    if (file && file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleApiKeyChange = (nextKey: string) => {
    setApiKey(nextKey);
    saveStoredGeminiApiKey(nextKey);
  };

  const handleExtract = async () => {
    setStatusMsg(null);
    setExtracting(true);
    try {
      if (selectedFile && apiKey.trim()) {
        const result = await extractVehicleDataWithGemini(selectedFile, apiKey);
        onExtracted(result);
        setStatusMsg({
          kind: 'ok',
          text: `Lectura multimodal lista (${result.detectedFields.length} campos detectados). Revisa antes de delegar.`,
        });
        return;
      }

      if (selectedFile && !apiKey.trim()) {
        setShowKeyConfig(true);
        setStatusMsg({
          kind: 'error',
          text: 'Para leer imagenes o PDFs automaticamente ingresa tu Gemini API Key local, o pega el texto del documento abajo.',
        });
        return;
      }

      if (!rawText.trim()) {
        setStatusMsg({
          kind: 'error',
          text: 'Sube una imagen/PDF o pega los datos del vehiculo para extraer la ficha.',
        });
        return;
      }

      const result = extractVehicleDataFromText(rawText);
      onExtracted(result);
      setStatusMsg({
        kind: 'ok',
        text:
          result.missingRequiredFields.length === 0
            ? `Ficha completa detectada (${result.detectedFields.length} campos).`
            : `Detectados ${result.detectedFields.length} campos. Falta confirmar: ${result.missingRequiredFields.join(', ')}.`,
      });
    } catch (error) {
      setStatusMsg({
        kind: 'error',
        text: error instanceof Error ? error.message : 'No se pudo extraer la ficha del documento.',
      });
    } finally {
      setExtracting(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold">
          <CozyIcon name="fileText" size={14} color="var(--color-accent)" />
          <span>1. Recibir documento</span>
        </span>
        <button
          type="button"
          onClick={() => setShowKeyConfig((prev) => !prev)}
          className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-accent)]"
        >
          <CozyIcon name="key" size={12} />
          <span>{apiKey.trim() ? 'API Key activa' : 'OCR Gemini (opcional)'}</span>
        </button>
      </div>

      {showKeyConfig && (
        <div className="space-y-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5">
          <label htmlFor="gemini-local-key" className="block text-[11px] font-medium">
            Gemini API Key local (solo se guarda en tu navegador)
          </label>
          <input
            id="gemini-local-key"
            type="password"
            placeholder="AIza..."
            value={apiKey}
            onChange={(event) => handleApiKeyChange(event.target.value)}
            className="cozy-input text-xs"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label htmlFor="quote-doc-kind" className="mb-1 block text-[11px] font-medium">
            Tipo de documento
          </label>
          <select
            id="quote-doc-kind"
            value={documentKind}
            onChange={(event) => onDocumentKindChange(event.target.value as DocumentKind)}
            className="cozy-input text-xs"
          >
            {(Object.keys(DOCUMENT_KIND_LABELS) as DocumentKind[]).map((kind) => (
              <option key={kind} value={kind}>
                {DOCUMENT_KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="quote-doc-file" className="mb-1 block text-[11px] font-medium">
            Imagen o PDF (opcional)
          </label>
          <input
            id="quote-doc-file"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFileChange}
            className="cozy-input text-[11px]"
          />
        </div>
      </div>

      {previewUrl && selectedFile && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2">
          <img
            src={previewUrl}
            alt={`Vista previa de ${selectedFile.name}`}
            className="h-12 w-16 rounded-lg object-cover"
          />
          <span className="truncate text-[11px] text-[var(--color-ink-muted)]">
            {selectedFile.name}
          </span>
        </div>
      )}

      <div>
        <label htmlFor="quote-raw-text" className="mb-1 block text-[11px] font-medium">
          O pega texto de tarjeta / factura / mensaje de WhatsApp
        </label>
        <textarea
          id="quote-raw-text"
          rows={3}
          placeholder="Ej. NISSAN VERSA 2022 Advance, VIN 3N1CN8AE1NL801234, Placas ABC-123-D, CP 06700, Amplia"
          value={rawText}
          onChange={(event) => onRawTextChange(event.target.value)}
          className="cozy-input resize-none text-xs"
        />
      </div>

      <button
        type="button"
        disabled={extracting}
        onClick={() => void handleExtract()}
        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--color-accent)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)] disabled:opacity-60"
      >
        <CozyIcon name="sparkles" size={14} />
        <span>{extracting ? 'Extrayendo datos...' : 'Extraer datos de la ficha'}</span>
      </button>

      {statusMsg && (
        <p
          role="status"
          className="text-[11px]"
          style={{
            color: statusMsg.kind === 'ok' ? 'var(--color-sage)' : 'var(--color-danger)',
          }}
        >
          {statusMsg.text}
        </p>
      )}
    </div>
  );
}
