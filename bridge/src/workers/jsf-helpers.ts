import type { Page } from 'playwright';

export interface HumanGateDetectionResult {
  readonly blocked: boolean;
  readonly reason: string | null;
}

const AUTH_URL_PATTERNS = ['/login', '/signin', '/auth', 'openid', 'sso'];

function stripAccentsLower(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Detector deterministico de barreras de login, 2FA o CAPTCHA.
 * El worker nunca evade estas barreras: siempre pausa y solicita validacion humana.
 */
export function detectHumanGateBarrier(
  pageUrl: string,
  bodyText: string,
  keywords: readonly string[],
): HumanGateDetectionResult {
  const lowerUrl = pageUrl.toLowerCase();
  const matchedUrl = AUTH_URL_PATTERNS.find((segment) => lowerUrl.includes(segment));
  if (matchedUrl) {
    return {
      blocked: true,
      reason: `El portal redirigio a una pantalla de autenticacion (${matchedUrl}).`,
    };
  }

  const normalizedBody = stripAccentsLower(bodyText);
  for (const rawKeyword of keywords) {
    const keyword = stripAccentsLower(rawKeyword.trim());
    if (!keyword) continue;
    if (normalizedBody.includes(keyword)) {
      return {
        blocked: true,
        reason: `Barrera detectada en pantalla ("${rawKeyword}"). Completa el paso manualmente.`,
      };
    }
  }

  return { blocked: false, reason: null };
}

/**
 * Espera a que la cola AJAX de PrimeFaces/JSF y los overlays de carga se liberen
 * antes de interactuar con el siguiente combo en cascada.
 */
export async function waitForJsfAjaxIdle(page: Page, timeoutMs = 8000): Promise<void> {
  try {
    await page.waitForFunction(
      () => {
        const win = window as unknown as {
          PrimeFaces?: { ajax?: { Queue?: { isEmpty?: () => boolean } } };
        };
        const queueEmpty =
          typeof win.PrimeFaces?.ajax?.Queue?.isEmpty === 'function'
            ? win.PrimeFaces.ajax.Queue.isEmpty()
            : true;

        const blockingOverlay = document.querySelector(
          '.ui-blockui:not([style*="display: none"]), .loading:not([style*="display: none"])',
        );
        return queueEmpty && !blockingOverlay;
      },
      undefined,
      { timeout: timeoutMs },
    );
  } catch {
    // Fallback no bloqueante si el portal no expone PrimeFaces global
  }
}

export function parseMxnCurrency(rawText: string): number | null {
  const cleaned = rawText.replace(/[^\d.,-]/g, '').trim();
  if (!cleaned) return null;

  // Normaliza separadores comunes en Mexico: "12,450.50" o "12450.50"
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;

  if (lastComma > -1 && lastDot > -1) {
    normalized = lastComma < lastDot ? cleaned.replace(/,/g, '') : cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastComma > -1) {
    const decimals = cleaned.length - lastComma - 1;
    normalized = decimals === 2 ? cleaned.replace(',', '.') : cleaned.replace(/,/g, '');
  }

  const value = Number(normalized);
  return Number.isFinite(value) && value >= 0 ? value : null;
}
