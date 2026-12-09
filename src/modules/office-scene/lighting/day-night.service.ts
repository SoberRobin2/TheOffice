import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';

export type DayPeriod = 'morning' | 'afternoon' | 'night';

export interface CozyLightingPreset {
  readonly period: DayPeriod;
  readonly isNight: boolean;
  readonly backgroundHex: string;
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly sunColor: string;
  readonly sunIntensity: number;
  readonly sunPosition: readonly [number, number, number];
  readonly warmLampIntensity: number;
  readonly windowGlowHex: string;
}

export function resolveDayPeriodFromHour(hour24: number): DayPeriod {
  if (!Number.isFinite(hour24) || hour24 < 0 || hour24 > 23) {
    throw new Error(`Hora fuera de rango (0..23): ${hour24}`);
  }
  if (hour24 >= 6 && hour24 < 14) return 'morning';
  if (hour24 >= 14 && hour24 < 19) return 'afternoon';
  return 'night';
}

export function getCozyLightingPreset(
  scheme: ResolvedColorScheme,
  hour24: number = new Date().getHours(),
): CozyLightingPreset {
  if (scheme === 'dark') {
    return {
      period: 'night',
      isNight: true,
      backgroundHex: '#1A1F2E',
      ambientColor: '#7B8CC4',
      ambientIntensity: 0.42,
      sunColor: '#98B4E8',
      sunIntensity: 0.48,
      sunPosition: [-7, 9, -5],
      warmLampIntensity: 2.2,
      windowGlowHex: '#253252',
    };
  }

  const naturalPeriod = resolveDayPeriodFromHour(hour24);
  if (naturalPeriod === 'afternoon') {
    return {
      period: 'afternoon',
      isNight: false,
      backgroundHex: '#F3E7D7',
      ambientColor: '#FFE8CC',
      ambientIntensity: 0.72,
      sunColor: '#FFD19A',
      sunIntensity: 1.45,
      sunPosition: [8, 9, 4],
      warmLampIntensity: 0.55,
      windowGlowHex: '#FFE4B8',
    };
  }

  return {
    period: 'morning',
    isNight: false,
    backgroundHex: '#F5EFE6',
    ambientColor: '#FFF7EC',
    ambientIntensity: 0.78,
    sunColor: '#FFF0D6',
    sunIntensity: 1.35,
    sunPosition: [6, 11, 6],
    warmLampIntensity: 0.25,
    windowGlowHex: '#DCEEFB',
  };
}
