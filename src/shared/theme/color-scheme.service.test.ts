import { beforeEach, describe, expect, it } from 'vitest';
import {
  COLOR_SCHEME_STORAGE_KEY,
  applyColorSchemeToMeta,
  computeNextTwoStatePreference,
  getStoredColorScheme,
  resolveColorScheme,
  setColorSchemePreference,
} from './color-scheme.service';

describe('color-scheme.service', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.head.innerHTML = '<meta name="color-scheme" content="light dark">';
  });

  it('sincroniza el override con <meta name="color-scheme"> y localStorage', () => {
    expect(getStoredColorScheme()).toBe('system');

    setColorSchemePreference('dark');
    expect(getStoredColorScheme()).toBe('dark');
    expect(document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')).toBe(
      'dark',
    );

    setColorSchemePreference('system');
    expect(window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)).toBeNull();
    expect(document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')).toBe(
      'light dark',
    );
  });

  it('aplica la regla de dos estados: vuelve a system cuando el objetivo coincide con el OS', () => {
    // OS en light, usuario en system -> cambia a dark literal
    expect(computeNextTwoStatePreference('system', 'light')).toBe('dark');
    // OS en light, usuario en dark -> volver a light coincide con OS, asi que limpia a system
    expect(computeNextTwoStatePreference('dark', 'light')).toBe('system');
    // OS en dark, usuario fijado en dark -> cambia a light literal
    expect(computeNextTwoStatePreference('dark', 'dark')).toBe('light');
    // Resuelve correctamente
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('light', 'dark')).toBe('light');

    applyColorSchemeToMeta('light');
    expect(document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')).toBe(
      'light',
    );
  });
});
