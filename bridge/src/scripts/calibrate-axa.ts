import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import {
  AXA_PROFILE_DIR,
  loadAxaConfig,
  sanitizeUrlForLogs,
} from '../security/config-loader.service.js';

async function main(): Promise<void> {
  const config = loadAxaConfig();
  mkdirSync(AXA_PROFILE_DIR, { recursive: true });

  console.log('=== Calibrador AXA MotorWorksites (TheOffice Bridge) ===');
  console.log(`Portal: ${sanitizeUrlForLogs(config.portalUrl)}`);
  console.log(`Perfil persistente local: ${AXA_PROFILE_DIR}`);
  console.log('');
  console.log('Pasos:');
  console.log('1. Inicia sesion normalmente en la ventana visible de AXA.');
  console.log('2. Realiza una cotizacion de ejemplo de auto.');
  console.log('3. Usa el Playwright Inspector (boton Pick locator) para copiar los selectores.');
  console.log('4. Pegalos en bridge/config/axa.config.local.json y cambia:');
  console.log('   "selectorsCalibrated": true, "mode": "live"');
  console.log('');

  const context = await chromium.launchPersistentContext(AXA_PROFILE_DIR, {
    headless: false,
    channel: config.browserChannel === 'chromium' ? undefined : config.browserChannel,
    viewport: { width: 1280, height: 860 },
  });

  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(config.portalUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.pause();
  await context.close();
}

main().catch((error) => {
  console.error('[Calibrador AXA] Error:', error instanceof Error ? error.message : error);
  process.exit(1);
});
