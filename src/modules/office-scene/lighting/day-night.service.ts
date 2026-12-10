import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';

export type DayPeriod = 'morning' | 'afternoon' | 'night';

export interface CozyLightingPreset {
  readonly period: DayPeriod;
  readonly isNight: boolean;
  readonly backgroundHex: string;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly sunColor: string;
  readonly sunIntensity: number;
  readonly sunPosition: readonly [number, number, number];
  readonly warmLampIntensity: number;
  readonly windowGlowHex: string;
  readonly grassColor: string;
  readonly hillColor: string;
  readonly waterColor: string;
  readonly sunbeamColor: string;
  readonly sunbeamOpacity: number;
  readonly showFireflies: boolean;
  readonly showDayBirds: boolean;
}

export interface AnalogClockAngles {
  readonly hourRad: number;
  readonly minuteRad: number;
  readonly secondRad: number;
}

export function resolveDayPeriodFromHour(hour24: number): DayPeriod {
  if (!Number.isFinite(hour24) || hour24 < 0 || hour24 > 23) {
    throw new Error(`Hora fuera de rango (0..23): ${hour24}`);
  }
  if (hour24 >= 6 && hour24 < 14) return 'morning';
  if (hour24 >= 14 && hour24 < 19) return 'afternoon';
  return 'night';
}

/**
 * Calcula los angulos en radianes (sentido horario en eje Z negativo de Three.js)
 * para las tres manecillas del reloj analogico de pared.
 */
export function computeAnalogClockAngles(date: Date): AnalogClockAngles {
  const seconds = date.getSeconds() + date.getMilliseconds() / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;

  const twoPi = Math.PI * 2;
  return {
    secondRad: -(seconds / 60) * twoPi,
    minuteRad: -(minutes / 60) * twoPi,
    hourRad: -(hours / 12) * twoPi,
  };
}

export function getCozyLightingPreset(
  scheme: ResolvedColorScheme,
  hour24: number = new Date().getHours(),
): CozyLightingPreset {
  if (scheme === 'dark') {
    return {
      period: 'night',
      isNight: true,
      backgroundHex: '#151B2B',
      fogNear: 26,
      fogFar: 58,
      ambientColor: '#7B8CC4',
      ambientIntensity: 0.44,
      sunColor: '#98B4E8',
      sunIntensity: 0.52,
      sunPosition: [-8, 11, -12],
      warmLampIntensity: 2.35,
      windowGlowHex: '#253252',
      grassColor: '#293B36',
      hillColor: '#1E273B',
      waterColor: '#263D5A',
      sunbeamColor: '#9AB8F5',
      sunbeamOpacity: 0.045,
      showFireflies: true,
      showDayBirds: false,
    };
  }

  const naturalPeriod = resolveDayPeriodFromHour(hour24);
  if (naturalPeriod === 'afternoon') {
    return {
      period: 'afternoon',
      isNight: false,
      backgroundHex: '#F3DFC6',
      fogNear: 28,
      fogFar: 62,
      ambientColor: '#FFE8CC',
      ambientIntensity: 0.74,
      sunColor: '#FFCA8A',
      sunIntensity: 1.48,
      sunPosition: [9, 10, -10],
      warmLampIntensity: 0.55,
      windowGlowHex: '#FFE4B8',
      grassColor: '#7A9B64',
      hillColor: '#63805B',
      waterColor: '#6BA5C4',
      sunbeamColor: '#FFE0A3',
      sunbeamOpacity: 0.085,
      showFireflies: false,
      showDayBirds: true,
    };
  }

  return {
    period: 'morning',
    isNight: false,
    backgroundHex: '#DCECF7',
    fogNear: 28,
    fogFar: 64,
    ambientColor: '#FFF7EC',
    ambientIntensity: 0.8,
    sunColor: '#FFF0D6',
    sunIntensity: 1.38,
    sunPosition: [7, 12, -11],
    warmLampIntensity: 0.25,
    windowGlowHex: '#DCEEFB',
    grassColor: '#7FA36B',
    hillColor: '#668860',
    waterColor: '#72B2D4',
    sunbeamColor: '#FFF3D1',
    sunbeamOpacity: 0.075,
    showFireflies: false,
    showDayBirds: true,
  };
}
