import { useEffect, useState } from 'react';
import { AGENT_PROTOCOL_VERSION } from '../modules/agent-protocol/agent-event.types';
import { CozyIcon } from '../shared/icons/CozyIcon';
import { officeDb } from '../shared/storage/db';
import { useColorScheme } from '../shared/theme/useColorScheme';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

type StorageHealth = 'checking' | 'ready' | 'error';

export function App() {
  const { resolved, toggle } = useColorScheme();
  const [storageHealth, setStorageHealth] = useState<StorageHealth>('checking');

  useEffect(() => {
    let active = true;
    officeDb
      .open()
      .then(() => {
        if (active) setStorageHealth('ready');
      })
      .catch(() => {
        if (active) setStorageHealth('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const isDark = resolved === 'dark';

  return (
    <div className="flex min-h-full flex-col bg-[var(--color-bg)] text-[var(--color-ink)]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-sm">
            <CozyIcon name="briefcase" size={20} />
          </span>
          <div>
            <h1 className="text-base font-semibold tracking-tight">TheOffice</h1>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Oficina Virtual 3D de Agentes · Protocolo v{AGENT_PROTOCOL_VERSION}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggle}
          aria-label={isDark ? 'Cambiar a modo dia' : 'Cambiar a modo noche'}
          className="cozy-panel flex cursor-pointer items-center gap-2 px-3.5 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)]"
        >
          <CozyIcon name={isDark ? 'sun' : 'moon'} size={18} />
          <span>{isDark ? 'Dia' : 'Noche'}</span>
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-6 pb-12">
        <WebGLErrorBoundary>
          <section className="cozy-panel w-full max-w-2xl p-8">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[var(--color-sage)] uppercase">
              <CozyIcon name="shieldCheck" size={16} />
              <span>Incremento 1 — Cimientos Verificados</span>
            </div>

            <h2 className="mt-3 text-2xl font-semibold tracking-tight">
              Base lista para construir tu oficina 3D
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Estan activos los design tokens Cozy Dia/Noche, la iconografia armonizada con
              morphicons, el almacenamiento local en IndexedDB con respaldo JSON y el bus de
              eventos preparado para agentes locales y el futuro Bridge.
            </p>

            <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
                <dt className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                  <CozyIcon name="cpu" size={15} />
                  <span>Protocolo</span>
                </dt>
                <dd className="mt-1 text-sm font-semibold">v{AGENT_PROTOCOL_VERSION}</dd>
              </div>

              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
                <dt className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                  <CozyIcon name="users" size={15} />
                  <span>Cupo Boutique</span>
                </dt>
                <dd className="mt-1 text-sm font-semibold">1 a 6 agentes</dd>
              </div>

              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
                <dt className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                  <CozyIcon name="checkCircle" size={15} />
                  <span>IndexedDB</span>
                </dt>
                <dd className="mt-1 text-sm font-semibold">
                  {storageHealth === 'ready'
                    ? 'Conectado'
                    : storageHealth === 'error'
                      ? 'Error local'
                      : 'Verificando...'}
                </dd>
              </div>
            </dl>
          </section>
        </WebGLErrorBoundary>
      </main>
    </div>
  );
}
