import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, type BrowserContext, type Page } from 'playwright';
import {
  AGENT_PROTOCOL_VERSION,
  type AgentLogLevel,
  type AgentProtocolEvent,
  type AgentStatus,
  type BridgeQuoteResultPayload,
  type QuoteStartCommand,
} from '../protocol/bridge-messages.types.js';
import {
  AXA_PROFILE_DIR,
  BRIDGE_ARTIFACTS_DIR,
  sanitizeUrlForLogs,
  type AxaPortalConfig,
} from '../security/config-loader.service.js';
import {
  detectHumanGateBarrier,
  parseMxnCurrency,
  waitForJsfAjaxIdle,
} from './jsf-helpers.js';

export interface HumanGateDecision {
  readonly decision: 'approved' | 'rejected';
  readonly feedback?: string;
}

export interface AxaWorkerTimings {
  readonly stepDelayMs: number;
}

export const DEFAULT_AXA_WORKER_TIMINGS: AxaWorkerTimings = {
  stepDelayMs: 900,
};

export interface WorkerRunContext {
  readonly command: QuoteStartCommand;
  readonly config: AxaPortalConfig;
  readonly signal: AbortSignal;
  readonly timings?: AxaWorkerTimings;
  emitEvent: (event: AgentProtocolEvent) => void;
  waitForHumanGate: (missionId: string) => Promise<HumanGateDecision>;
}

function makeEventHelpers(ctx: WorkerRunContext) {
  const { agentId, missionId } = ctx.command;

  const status = (previousStatus: AgentStatus, nextStatus: AgentStatus) => {
    ctx.emitEvent({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId,
      timestamp: new Date().toISOString(),
      source: 'bridge',
      type: 'agent.status_changed',
      previousStatus,
      nextStatus,
      missionId,
    });
  };

  const log = (level: AgentLogLevel, message: string) => {
    ctx.emitEvent({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId,
      timestamp: new Date().toISOString(),
      source: 'bridge',
      type: 'agent.log_appended',
      missionId,
      level,
      message,
    });
  };

  const requestHumanGate = (summary: string) => {
    status('working', 'waiting_approval');
    ctx.emitEvent({
      protocolVersion: AGENT_PROTOCOL_VERSION,
      eventId: crypto.randomUUID(),
      agentId,
      timestamp: new Date().toISOString(),
      source: 'bridge',
      type: 'mission.approval_requested',
      missionId,
      summary,
    });
    log('approval', summary);
  };

  return { status, log, requestHumanGate };
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolvePromise, rejectPromise) => {
    if (signal.aborted) {
      rejectPromise(new Error('Cotizacion cancelada.'));
      return;
    }
    const handle = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolvePromise();
    }, ms);
    const onAbort = () => {
      clearTimeout(handle);
      rejectPromise(new Error('Cotizacion cancelada.'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function buildDryRunAxaResult(command: QuoteStartCommand): BridgeQuoteResultPayload {
  const { vehicle } = command;
  const year = vehicle.year ?? 2022;
  const base =
    vehicle.coverage === 'amplia' ? 12100 : vehicle.coverage === 'limitada' ? 7850 : 5100;
  const factor = Math.max(0.78, 1.32 - Math.max(0, 2026 - year) * 0.04);
  const annualPremium = Math.round((base * factor) / 10) * 10;
  const monthlyPremium = Math.round((annualPremium * 1.06) / 12);

  return {
    annualPremium,
    monthlyPremium,
    deductibleDamage: vehicle.coverage === 'rc' ? 'No aplica' : '5%',
    deductibleTheft: vehicle.coverage === 'rc' ? 'No aplica' : '10%',
    folio: `AXA-BRG-${command.missionId.slice(0, 6).toUpperCase()}`,
    sourceLabel: 'Bridge AXA (modo dry-run)',
    notes: 'Prueba controlada exitosa. Ejecuta calibrate:axa para conectar modo live.',
  };
}

async function runDryRun(ctx: WorkerRunContext): Promise<BridgeQuoteResultPayload> {
  const emit = makeEventHelpers(ctx);
  const waitMs = ctx.timings?.stepDelayMs ?? DEFAULT_AXA_WORKER_TIMINGS.stepDelayMs;
  const { vehicle, missionId } = ctx.command;

  emit.status('idle', 'planning');
  emit.log('info', 'Conectando con AXA MotorWorksites (modo prueba controlada Bridge)...');
  await delay(waitMs, ctx.signal);

  emit.status('planning', 'working');
  emit.log(
    'progress',
    `Preparando ficha AXA para ${vehicle.brand} ${vehicle.model} ${vehicle.year ?? ''} (CP ${vehicle.postalCode}).`,
  );
  await delay(waitMs, ctx.signal);

  emit.requestHumanGate(
    'Puerta Human-in-the-Loop (AXA): confirma Login / CAPTCHA para continuar.',
  );

  const gate = await ctx.waitForHumanGate(missionId);
  if (gate.decision === 'rejected') {
    throw new Error(gate.feedback || 'Cancelado por el Jefe en puerta de validacion AXA.');
  }

  emit.status('waiting_approval', 'working');
  emit.log('progress', 'Validacion humana confirmada. Extrayendo cotizacion AXA...');
  await delay(waitMs, ctx.signal);

  return buildDryRunAxaResult(ctx.command);
}

async function fillAndSelectIfPresent(page: Page, selector: string, value: string): Promise<void> {
  if (!selector || !value) return;
  const locator = page.locator(selector).first();
  await locator.waitFor({ state: 'visible', timeout: 10000 });

  const tagName = await locator.evaluate((el) => el.tagName.toLowerCase());
  if (tagName === 'select') {
    await locator.selectOption({ label: value }).catch(async () => {
      await locator.selectOption(value);
    });
  } else {
    await locator.fill(value);
  }
  await waitForJsfAjaxIdle(page);
}

async function runLive(ctx: WorkerRunContext): Promise<BridgeQuoteResultPayload> {
  const emit = makeEventHelpers(ctx);
  const { config, command } = ctx;
  const { vehicle, missionId } = command;

  mkdirSync(AXA_PROFILE_DIR, { recursive: true });
  mkdirSync(BRIDGE_ARTIFACTS_DIR, { recursive: true });

  let context: BrowserContext | null = null;
  try {
    emit.status('idle', 'planning');
    emit.log('info', `Abriendo navegador visible en ${sanitizeUrlForLogs(config.portalUrl)}...`);

    context = await chromium.launchPersistentContext(AXA_PROFILE_DIR, {
      headless: false,
      channel: config.browserChannel === 'chromium' ? undefined : config.browserChannel,
      viewport: { width: 1280, height: 860 },
    });

    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto(config.portalUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitForJsfAjaxIdle(page);

    emit.status('planning', 'working');

    // Detector obligatorio Human-in-the-Loop para Login / 2FA / CAPTCHA
    const bodyText = await page.evaluate(() => document.body?.innerText ?? '');
    const gateCheck = detectHumanGateBarrier(page.url(), bodyText, config.humanGateKeywords);
    if (gateCheck.blocked) {
      emit.requestHumanGate(
        `AXA requiere intervencion humana: ${gateCheck.reason} Completa el paso en la ventana abierta y pulsa Continuar.`,
      );
      const decision = await ctx.waitForHumanGate(missionId);
      if (decision.decision === 'rejected') {
        throw new Error(decision.feedback || 'Cancelado por el Jefe durante autenticacion AXA.');
      }
      emit.status('waiting_approval', 'working');
      await waitForJsfAjaxIdle(page);
    }

    if (!config.selectorsCalibrated) {
      emit.requestHumanGate(
        "Portal AXA abierto. Ejecuta 'npm run calibrate:axa' en bridge/ para mapear los selectores JSF de tu worksite.",
      );
      const decision = await ctx.waitForHumanGate(missionId);
      if (decision.decision === 'rejected') {
        throw new Error(decision.feedback || 'Cotizacion AXA cancelada antes de calibrar.');
      }
      const screenshotPath = resolve(BRIDGE_ARTIFACTS_DIR, `axa-${missionId}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      return {
        annualPremium: null,
        monthlyPremium: null,
        deductibleDamage: 'Pendiente',
        deductibleTheft: 'Pendiente',
        folio: `AXA-CAL-${missionId.slice(0, 6).toUpperCase()}`,
        sourceLabel: 'AXA MotorWorksites (pendiente calibracion)',
        notes: 'Captura guardada localmente en bridge/artifacts/. Completa selectores en axa.config.local.json.',
        screenshotPath,
      };
    }

    const sel = config.selectors;
    if (sel.autoQuoteMenuLink) {
      await page.locator(sel.autoQuoteMenuLink).first().click();
      await waitForJsfAjaxIdle(page);
    }

    emit.log('progress', `Capturando cascada JSF en AXA para ${vehicle.brand} ${vehicle.model}...`);
    await fillAndSelectIfPresent(page, sel.postalCodeInput, vehicle.postalCode);
    await fillAndSelectIfPresent(page, sel.brandSelect, vehicle.brand);
    await fillAndSelectIfPresent(page, sel.modelSelect, vehicle.model);
    await fillAndSelectIfPresent(page, sel.yearSelect, vehicle.year ? String(vehicle.year) : '');
    await fillAndSelectIfPresent(page, sel.versionSelect, vehicle.version);
    await fillAndSelectIfPresent(page, sel.coverageSelect, vehicle.coverage);

    if (sel.quoteSubmitButton) {
      await page.locator(sel.quoteSubmitButton).first().click();
      await waitForJsfAjaxIdle(page, 15000);
    }

    const readText = async (selector: string): Promise<string> => {
      if (!selector) return '';
      return (await page.locator(selector).first().textContent())?.trim() ?? '';
    };

    const annualRaw = await readText(sel.annualPremiumOutput);
    const monthlyRaw = await readText(sel.monthlyPremiumOutput);
    const folioRaw = await readText(sel.folioOutput);

    const screenshotPath = resolve(BRIDGE_ARTIFACTS_DIR, `axa-${missionId}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true });

    return {
      annualPremium: parseMxnCurrency(annualRaw),
      monthlyPremium: parseMxnCurrency(monthlyRaw),
      deductibleDamage: vehicle.coverage === 'rc' ? 'No aplica' : '5%',
      deductibleTheft: vehicle.coverage === 'rc' ? 'No aplica' : '10%',
      folio: folioRaw || `AXA-LIVE-${missionId.slice(0, 6).toUpperCase()}`,
      sourceLabel: 'AXA MotorWorksites (Live)',
      notes: 'Cotizacion extraida desde ventana visible de AXA con sesion local.',
      screenshotPath,
    };
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
  }
}

export async function runAxaWorksitesWorker(
  ctx: WorkerRunContext,
): Promise<BridgeQuoteResultPayload> {
  const effectiveMode = ctx.command.mode ?? ctx.config.mode;
  if (effectiveMode === 'live') {
    return runLive(ctx);
  }
  return runDryRun(ctx);
}
