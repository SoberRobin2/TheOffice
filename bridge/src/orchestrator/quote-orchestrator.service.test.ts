import { describe, expect, it } from 'vitest';
import type { BridgeServerMessage, QuoteStartCommand } from '../protocol/bridge-messages.types.js';
import type { AxaPortalConfig } from '../security/config-loader.service.js';
import { QuoteOrchestrator } from './quote-orchestrator.service.js';

const TEST_CONFIG: AxaPortalConfig = {
  portalUrl: 'https://portal.axa.com.mx/MotorWorksites/MenuInicio.jsf',
  mode: 'dry-run',
  browserChannel: 'msedge',
  selectorsCalibrated: false,
  humanGateKeywords: ['login', 'captcha'],
  selectors: {
    autoQuoteMenuLink: '',
    postalCodeInput: '',
    brandSelect: '',
    modelSelect: '',
    yearSelect: '',
    versionSelect: '',
    coverageSelect: '',
    quoteSubmitButton: '',
    annualPremiumOutput: '',
    monthlyPremiumOutput: '',
    folioOutput: '',
  },
  isLocalConfigured: false,
  configPath: 'test',
};

function makeCommand(missionId: string): QuoteStartCommand {
  return {
    type: 'quote.start',
    jobId: 'job-1',
    missionId,
    agentId: 'axa-1',
    insurerCode: 'axa',
    mode: 'dry-run',
    vehicle: {
      brand: 'NISSAN',
      model: 'VERSA',
      year: 2022,
      version: 'Advance',
      vin: '3N1CN8AE1NL801234',
      plates: 'ABC-123-D',
      postalCode: '06700',
      usage: 'particular',
      coverage: 'amplia',
      paymentFrequency: 'anual',
      ownerName: 'Juan',
      notes: '',
    },
  };
}

function waitFor(predicate: () => boolean, timeoutMs = 1500): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      if (predicate()) return resolve();
      if (Date.now() - start > timeoutMs) {
        return reject(new Error('Tiempo de espera agotado en test de orquestador.'));
      }
      setTimeout(check, 10);
    };
    check();
  });
}

describe('QuoteOrchestrator', () => {
  it('pausa en Human-in-the-Loop (waiting_approval) y entrega quote.result al aprobar', async () => {
    const orchestrator = new QuoteOrchestrator({
      axaConfig: TEST_CONFIG,
      timings: { stepDelayMs: 15 },
      completionCooldownMs: 20,
    });

    const messages: BridgeServerMessage[] = [];
    const broadcast = (msg: BridgeServerMessage) => messages.push(msg);

    const runPromise = orchestrator.startQuote(makeCommand('m-approve'), broadcast);

    await waitFor(() =>
      messages.some(
        (m) =>
          m.type === 'bridge.protocol_event' &&
          m.event.type === 'mission.approval_requested',
      ),
    );

    const resolved = orchestrator.resolveHumanGate('m-approve', 'approved', undefined, broadcast);
    expect(resolved).toBe(true);

    await runPromise;

    const resultMsg = messages.find((m) => m.type === 'quote.result');
    expect(resultMsg).toBeDefined();
    if (resultMsg?.type === 'quote.result') {
      expect(resultMsg.result.annualPremium).toBeGreaterThan(0);
      expect(resultMsg.result.sourceLabel).toContain('dry-run');
    }

    expect(
      messages.some(
        (m) => m.type === 'bridge.protocol_event' && m.event.type === 'mission.completed',
      ),
    ).toBe(true);

    orchestrator.shutdown();
  });

  it('cambia a error si el Jefe rechaza la puerta Human-in-the-Loop', async () => {
    const orchestrator = new QuoteOrchestrator({
      axaConfig: TEST_CONFIG,
      timings: { stepDelayMs: 15 },
      completionCooldownMs: 20,
    });

    const messages: BridgeServerMessage[] = [];
    const broadcast = (msg: BridgeServerMessage) => messages.push(msg);

    const runPromise = orchestrator.startQuote(makeCommand('m-reject'), broadcast);

    await waitFor(() =>
      messages.some(
        (m) =>
          m.type === 'bridge.protocol_event' &&
          m.event.type === 'mission.approval_requested',
      ),
    );

    orchestrator.resolveHumanGate('m-reject', 'rejected', 'Sesion expirada', broadcast);
    await runPromise;

    expect(
      messages.some(
        (m) =>
          m.type === 'bridge.protocol_event' &&
          m.event.type === 'agent.status_changed' &&
          m.event.nextStatus === 'error',
      ),
    ).toBe(true);
    expect(messages.some((m) => m.type === 'quote.result')).toBe(false);

    orchestrator.shutdown();
  });
});
