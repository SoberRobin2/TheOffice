import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CozyIcon } from '../../../shared/icons/CozyIcon';
import { useAgentsStore } from '../../agents/agents.store';
import { getInsurerMeta, type InsurerCode } from '../../agents/agents.types';
import type { DocumentExtractionResult } from '../document-intake.service';
import { findQuoteDirector } from '../quote-director.service';
import { useQuotesStore } from '../quotes.store';
import {
  createEmptyVehicleIntake,
  type CoveragePackage,
  type DocumentKind,
  type PaymentFrequency,
  type VehicleIntakeData,
  type VehicleUsage,
} from '../quotes.types';
import { QuoteComparisonCard } from './QuoteComparisonCard';
import { QuoteDocumentIntakeSection } from './QuoteDocumentIntakeSection';

interface QuoteDirectorDrawerProps {
  onClose: () => void;
  onFocusAgent: (agentId: string, slotIndex: number) => void;
}

export function QuoteDirectorDrawer({ onClose, onFocusAgent }: QuoteDirectorDrawerProps) {
  const agents = useAgentsStore((state) => state.agents);
  const jobs = useQuotesStore((state) => state.jobs);
  const setupQuotingOfficeTeam = useQuotesStore((state) => state.setupQuotingOfficeTeam);
  const submitAndDelegateQuoteJob = useQuotesStore((state) => state.submitAndDelegateQuoteJob);
  const resumeBridgeHumanGate = useQuotesStore((state) => state.resumeBridgeHumanGate);

  const [documentKind, setDocumentKind] = useState<DocumentKind>('tarjeta_circulacion');
  const [sourceDocumentName, setSourceDocumentName] = useState('');
  const [rawText, setRawText] = useState('');
  const [vehicle, setVehicle] = useState<VehicleIntakeData>(() => createEmptyVehicleIntake());
  const [selectedInsurers, setSelectedInsurers] = useState<InsurerCode[]>([]);
  const seenInsurerCodesRef = useRef<Set<InsurerCode>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const director = useMemo(() => findQuoteDirector(agents), [agents]);
  const specialists = useMemo(
    () =>
      agents.filter(
        (agent): agent is typeof agent & { insurerCode: InsurerCode } =>
          agent.agentKind === 'insurer_specialist' && Boolean(agent.insurerCode),
      ),
    [agents],
  );

  useEffect(() => {
    const availableCodes = [...new Set(specialists.map((s) => s.insurerCode))];
    const newlyAdded = availableCodes.filter((code) => !seenInsurerCodesRef.current.has(code));
    seenInsurerCodesRef.current = new Set(availableCodes);

    setSelectedInsurers((prev) => {
      const stillValid = prev.filter((code) => availableCodes.includes(code));
      if (newlyAdded.length === 0 && stillValid.length === prev.length) {
        return prev;
      }
      return [...new Set([...stillValid, ...newlyAdded])];
    });
  }, [specialists]);

  const needsQuickSetup = !director || specialists.length === 0;

  const updateField = <K extends keyof VehicleIntakeData>(
    key: K,
    value: VehicleIntakeData[K],
  ) => {
    setVehicle((prev) => ({ ...prev, [key]: value }));
  };

  const handleExtracted = (result: DocumentExtractionResult) => {
    setVehicle((prev) => ({
      ...prev,
      ...result.vehicle,
      notes: prev.notes,
    }));
  };

  const toggleInsurer = (code: InsurerCode) => {
    setSelectedInsurers((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleSetupTeam = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const { createdCount } = await setupQuotingOfficeTeam();
      setInfoMsg(
        createdCount > 0
          ? `Oficina armada (${createdCount} puestos creados: Director y especialistas).`
          : 'El equipo base de cotizacion ya esta activo.',
      );
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo armar el equipo.');
    }
  };

  const handleDelegate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const { job, missingInsurers } = await submitAndDelegateQuoteJob({
        documentKind,
        sourceDocumentName,
        rawExtractedText: rawText,
        vehicle,
        requestedInsurers: selectedInsurers,
      });
      setInfoMsg(
        missingInsurers.length > 0
          ? `Delegado a ${job.subQuotes.length} especialista(s). Faltan: ${missingInsurers.join(', ')}.`
          : `Director delego en paralelo a ${job.subQuotes.length} especialista(s). Observa la oficina 3D.`,
      );
      setVehicle(createEmptyVehicleIntake());
      setRawText('');
      setSourceDocumentName('');
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo delegar la cotizacion.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside
      aria-label="Oficina de Cotizaciones"
      className="cozy-panel pointer-events-auto fixed top-20 right-4 bottom-24 z-30 flex w-[min(94vw,430px)] flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-accent)] text-[var(--color-accent-ink)]">
            <CozyIcon name="award" size={17} />
          </span>
          <div>
            <h2 className="text-sm font-semibold leading-tight">Oficina de Cotizaciones</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Director recibe documento y delega a especialistas
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar oficina de cotizaciones"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)]"
        >
          <CozyIcon name="close" size={16} />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {needsQuickSetup && (
          <div className="space-y-2 rounded-2xl border border-[var(--color-amber)] bg-[var(--color-surface-muted)] p-3.5">
            <p className="text-xs font-semibold">Falta completar tu celula de cotizacion</p>
            <p className="text-[11px] text-[var(--color-ink-muted)]">
              Crea en un clic al Director de Cotizaciones y a los subagentes AXA y Chubb en los
              escritorios disponibles.
            </p>
            <button
              type="button"
              onClick={() => void handleSetupTeam()}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3 py-2 text-xs font-medium text-[var(--color-accent-ink)]"
            >
              <CozyIcon name="userPlus" size={14} />
              <span>Armar Oficina de Cotizacion</span>
            </button>
          </div>
        )}

        <QuoteDocumentIntakeSection
          documentKind={documentKind}
          rawText={rawText}
          onDocumentKindChange={setDocumentKind}
          onRawTextChange={setRawText}
          onDocumentNameChange={setSourceDocumentName}
          onExtracted={handleExtracted}
        />

        <form onSubmit={handleDelegate} className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold">
            <CozyIcon name="car" size={14} color="var(--color-accent)" />
            <span>2. Ficha verificada y delegacion</span>
          </span>

          <div className="grid grid-cols-2 gap-2">
            <input type="text" required placeholder="Marca *" value={vehicle.brand} onChange={(e) => updateField('brand', e.target.value.toUpperCase())} className="cozy-input text-xs" aria-label="Marca" />
            <input type="text" required placeholder="Submarca / Modelo *" value={vehicle.model} onChange={(e) => updateField('model', e.target.value.toUpperCase())} className="cozy-input text-xs" aria-label="Submarca" />
            <input type="number" required min={1990} max={2027} placeholder="Año *" value={vehicle.year ?? ''} onChange={(e) => updateField('year', e.target.value ? Number(e.target.value) : null)} className="cozy-input text-xs" aria-label="Año" />
            <input type="text" required maxLength={5} placeholder="CP (5 digitos) *" value={vehicle.postalCode} onChange={(e) => updateField('postalCode', e.target.value.replace(/\D/g, '').slice(0, 5))} className="cozy-input text-xs" aria-label="Codigo postal" />
            <input type="text" placeholder="Version" value={vehicle.version} onChange={(e) => updateField('version', e.target.value)} className="cozy-input col-span-2 text-xs" aria-label="Version" />
            <input type="text" maxLength={17} placeholder="NIV / VIN (17 caract.)" value={vehicle.vin} onChange={(e) => updateField('vin', e.target.value.toUpperCase())} className="cozy-input text-xs" aria-label="NIV" />
            <input type="text" placeholder="Placas" value={vehicle.plates} onChange={(e) => updateField('plates', e.target.value.toUpperCase())} className="cozy-input text-xs" aria-label="Placas" />
            <select aria-label="Uso" value={vehicle.usage} onChange={(e) => updateField('usage', e.target.value as VehicleUsage)} className="cozy-input text-xs">
              <option value="particular">Uso particular</option>
              <option value="plataforma">Plataforma</option>
              <option value="comercial">Comercial</option>
            </select>
            <select aria-label="Cobertura" value={vehicle.coverage} onChange={(e) => updateField('coverage', e.target.value as CoveragePackage)} className="cozy-input text-xs">
              <option value="amplia">Amplia</option>
              <option value="limitada">Limitada</option>
              <option value="rc">Resp. Civil</option>
            </select>
            <select aria-label="Forma de pago" value={vehicle.paymentFrequency} onChange={(e) => updateField('paymentFrequency', e.target.value as PaymentFrequency)} className="cozy-input col-span-2 text-xs">
              <option value="anual">Pago anual</option>
              <option value="semestral">Semestral</option>
              <option value="trimestral">Trimestral</option>
              <option value="mensual">Mensual</option>
            </select>
          </div>

          {specialists.length > 0 && (
            <fieldset className="space-y-1.5">
              <legend className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                Especialistas que recibiran la ficha
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {specialists.map((agent) => {
                  const meta = getInsurerMeta(agent.insurerCode);
                  const checked = selectedInsurers.includes(agent.insurerCode);
                  return (
                    <label
                      key={agent.id}
                      className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs"
                      style={{
                        borderColor: checked ? meta.accentColor : 'var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                      }}
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleInsurer(agent.insurerCode)} />
                      <span>{meta.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {errorMsg && <p role="alert" className="text-xs text-[var(--color-danger)]">{errorMsg}</p>}
          {infoMsg && <p role="status" className="text-xs text-[var(--color-sage)]">{infoMsg}</p>}

          <button
            type="submit"
            disabled={submitting || !director || specialists.length === 0}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-4 py-2 text-xs font-medium text-[var(--color-accent-ink)] disabled:opacity-50"
          >
            <CozyIcon name="arrowRight" size={14} />
            <span>Delegar a subagentes</span>
          </button>
        </form>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-[var(--color-ink-muted)] uppercase">
            Comparativos recientes ({jobs.length})
          </h3>
          {jobs.length === 0 ? (
            <p className="text-xs text-[var(--color-ink-muted)]">
              Cuando el Director delegue una ficha, aqui veras las primas comparadas en vivo.
            </p>
          ) : (
            jobs.map((job) => (
              <QuoteComparisonCard
                key={job.id}
                job={job}
                agents={agents}
                onFocusAgent={onFocusAgent}
                onResumeHumanGate={resumeBridgeHumanGate}
              />
            ))
          )}
        </section>
      </div>
    </aside>
  );
}
