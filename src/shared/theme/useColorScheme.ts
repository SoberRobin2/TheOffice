import { useCallback, useEffect, useState } from 'react';
import {
  applyColorSchemeToMeta,
  computeNextTwoStatePreference,
  getStoredColorScheme,
  getSystemColorScheme,
  resolveColorScheme,
  setColorSchemePreference,
  subscribeColorSchemeChanges,
  type ColorSchemePreference,
  type ResolvedColorScheme,
} from './color-scheme.service';

export interface UseColorSchemeResult {
  preference: ColorSchemePreference;
  resolved: ResolvedColorScheme;
  toggle: () => void;
  setPreference: (next: ColorSchemePreference) => void;
}

export function useColorScheme(): UseColorSchemeResult {
  const [preference, setPreferenceState] = useState<ColorSchemePreference>(() =>
    getStoredColorScheme(),
  );
  const [resolved, setResolved] = useState<ResolvedColorScheme>(() =>
    resolveColorScheme(getStoredColorScheme(), getSystemColorScheme()),
  );

  useEffect(() => {
    applyColorSchemeToMeta(preference);
    return subscribeColorSchemeChanges((nextPreference, nextResolved) => {
      setPreferenceState(nextPreference);
      setResolved(nextResolved);
    });
  }, [preference]);

  const setPreference = useCallback((next: ColorSchemePreference) => {
    setColorSchemePreference(next);
    setPreferenceState(next);
    setResolved(resolveColorScheme(next, getSystemColorScheme()));
  }, []);

  const toggle = useCallback(() => {
    const systemScheme = getSystemColorScheme();
    const next = computeNextTwoStatePreference(preference, systemScheme);
    setPreference(next);
  }, [preference, setPreference]);

  return { preference, resolved, toggle, setPreference };
}
