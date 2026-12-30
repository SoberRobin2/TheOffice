import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type AxaWorkerMode = 'dry-run' | 'live';
export type BrowserChannel = 'msedge' | 'chrome' | 'chromium';

export interface AxaSelectorsConfig {
  readonly autoQuoteMenuLink: string;
  readonly postalCodeInput: string;
  readonly brandSelect: string;
  readonly modelSelect: string;
  readonly yearSelect: string;
  readonly versionSelect: string;
  readonly coverageSelect: string;
  readonly quoteSubmitButton: string;
  readonly annualPremiumOutput: string;
  readonly monthlyPremiumOutput: string;
  readonly folioOutput: string;
}

export interface AxaPortalConfig {
  readonly portalUrl: string;
  readonly mode: AxaWorkerMode;
  readonly browserChannel: BrowserChannel;
  readonly selectorsCalibrated: boolean;
  readonly humanGateKeywords: readonly string[];
  readonly selectors: AxaSelectorsConfig;
  readonly isLocalConfigured: boolean;
  readonly configPath: string;
}

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
export const BRIDGE_ROOT = resolve(MODULE_DIR, '../..');
export const AXA_LOCAL_CONFIG_PATH = resolve(BRIDGE_ROOT, 'config/axa.config.local.json');
export const AXA_EXAMPLE_CONFIG_PATH = resolve(BRIDGE_ROOT, 'config/axa.config.example.json');
export const AXA_PROFILE_DIR = resolve(BRIDGE_ROOT, '.profiles/axa');
export const BRIDGE_ARTIFACTS_DIR = resolve(BRIDGE_ROOT, 'artifacts');

export function sanitizeUrlForLogs(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return '[URL invalida]';
  }
}

export function loadAxaConfig(): AxaPortalConfig {
  const isLocalConfigured = existsSync(AXA_LOCAL_CONFIG_PATH);
  const targetPath = isLocalConfigured ? AXA_LOCAL_CONFIG_PATH : AXA_EXAMPLE_CONFIG_PATH;

  if (!existsSync(targetPath)) {
    throw new Error(`No se encontro archivo de configuracion AXA en ${targetPath}.`);
  }

  const rawText = readFileSync(targetPath, 'utf-8');
  const parsed = JSON.parse(rawText) as Record<string, unknown>;

  const portalUrl = typeof parsed.portalUrl === 'string' ? parsed.portalUrl.trim() : '';
  if (!portalUrl.startsWith('https://')) {
    throw new Error('La URL del portal AXA debe iniciar con https:// por seguridad.');
  }

  const mode = parsed.mode;
  if (mode !== 'dry-run' && mode !== 'live') {
    throw new Error(`Modo AXA invalido: "${String(mode)}". Usa "dry-run" o "live".`);
  }

  const browserChannel =
    parsed.browserChannel === 'chrome' || parsed.browserChannel === 'chromium'
      ? parsed.browserChannel
      : 'msedge';

  const humanGateKeywords = Array.isArray(parsed.humanGateKeywords)
    ? parsed.humanGateKeywords.filter((item): item is string => typeof item === 'string')
    : ['iniciar sesion', 'contrasena', 'password', 'captcha', 'verificacion'];

  const rawSelectors =
    typeof parsed.selectors === 'object' && parsed.selectors !== null
      ? (parsed.selectors as Record<string, unknown>)
      : {};

  const pick = (key: keyof AxaSelectorsConfig): string =>
    typeof rawSelectors[key] === 'string' ? (rawSelectors[key] as string).trim() : '';

  return {
    portalUrl,
    mode,
    browserChannel,
    selectorsCalibrated: Boolean(parsed.selectorsCalibrated),
    humanGateKeywords,
    selectors: {
      autoQuoteMenuLink: pick('autoQuoteMenuLink'),
      postalCodeInput: pick('postalCodeInput'),
      brandSelect: pick('brandSelect'),
      modelSelect: pick('modelSelect'),
      yearSelect: pick('yearSelect'),
      versionSelect: pick('versionSelect'),
      coverageSelect: pick('coverageSelect'),
      quoteSubmitButton: pick('quoteSubmitButton'),
      annualPremiumOutput: pick('annualPremiumOutput'),
      monthlyPremiumOutput: pick('monthlyPremiumOutput'),
      folioOutput: pick('folioOutput'),
    },
    isLocalConfigured,
    configPath: targetPath,
  };
}
