export type ColorSchemePreference = 'system' | 'light' | 'dark';
export type ResolvedColorScheme = 'light' | 'dark';

export const COLOR_SCHEME_STORAGE_KEY = 'theoffice-color-scheme';

function isExplicitScheme(value: string | null): value is ResolvedColorScheme {
  return value === 'light' || value === 'dark';
}

export function getStoredColorScheme(): ColorSchemePreference {
  try {
    const raw = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return isExplicitScheme(raw) ? raw : 'system';
  } catch {
    return 'system';
  }
}

export function getSystemColorScheme(): ResolvedColorScheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveColorScheme(
  preference: ColorSchemePreference,
  systemScheme: ResolvedColorScheme = getSystemColorScheme(),
): ResolvedColorScheme {
  return preference === 'system' ? systemScheme : preference;
}

export function applyColorSchemeToMeta(preference: ColorSchemePreference): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) return;
  meta.setAttribute('content', preference === 'system' ? 'light dark' : preference);
}

export function setColorSchemePreference(preference: ColorSchemePreference): void {
  applyColorSchemeToMeta(preference);
  try {
    if (preference === 'system') {
      window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, preference);
    }
  } catch {
    // El tema visual ya quedo aplicado en <meta> aunque el navegador bloquee storage
  }
}

/**
 * Regla de toggle de dos estados: calcula el opuesto al tema actualmente visible.
 * Si ese objetivo coincide con la preferencia del sistema operativo, vuelve a 'system'
 * (borrando el override) para no dejar al usuario anclado sin querer.
 */
export function computeNextTwoStatePreference(
  currentPreference: ColorSchemePreference,
  systemScheme: ResolvedColorScheme,
): ColorSchemePreference {
  const rendered = resolveColorScheme(currentPreference, systemScheme);
  const target: ResolvedColorScheme = rendered === 'dark' ? 'light' : 'dark';
  return target === systemScheme ? 'system' : target;
}

export function subscribeColorSchemeChanges(
  onChange: (preference: ColorSchemePreference, resolved: ResolvedColorScheme) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};

  const notify = () => {
    const preference = getStoredColorScheme();
    applyColorSchemeToMeta(preference);
    onChange(preference, resolveColorScheme(preference, getSystemColorScheme()));
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === COLOR_SCHEME_STORAGE_KEY) {
      notify();
    }
  };

  window.addEventListener('storage', handleStorage);

  const mediaQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;
  mediaQuery?.addEventListener('change', notify);

  return () => {
    window.removeEventListener('storage', handleStorage);
    mediaQuery?.removeEventListener('change', notify);
  };
}
