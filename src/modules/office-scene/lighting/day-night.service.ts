import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';
import type { OfficeBiomeId } from '../biomes/biome.types';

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

function getLeonidaKeysPreset(
  scheme: ResolvedColorScheme,
  hour24: number,
): CozyLightingPreset {
  if (scheme === 'dark') {
    return {
      period: 'night',
      isNight: true,
      backgroundHex: '#121B30',
      fogNear: 30,
      fogFar: 70,
      ambientColor: '#7D96CE',
      ambientIntensity: 0.46,
      sunColor: '#A9C6F5',
      sunIntensity: 0.55,
      sunPosition: [-8, 11, -12],
      warmLampIntensity: 2.4,
      windowGlowHex: '#20365A',
      grassColor: '#8B8170', // Arena coralina iluminada por la luna
      hillColor: '#196678', // Bajos de arrecife turquesa nocturno
      waterColor: '#0E3552', // Mar profundo nocturno
      sunbeamColor: '#A4C2F8',
      sunbeamOpacity: 0.05,
      showFireflies: false,
      showDayBirds: false,
    };
  }

  const naturalPeriod = resolveDayPeriodFromHour(hour24);
  if (naturalPeriod === 'afternoon') {
    return {
      period: 'afternoon',
      isNight: false,
      backgroundHex: '#F7C8A8', // Atardecer calido coral-dorado estilo Leonida / Vice
      fogNear: 30,
      fogFar: 72,
      ambientColor: '#FFE5CC',
      ambientIntensity: 0.78,
      sunColor: '#FFBA7A',
      sunIntensity: 1.54,
      sunPosition: [10, 9, -12],
      warmLampIntensity: 0.6,
      windowGlowHex: '#FFD8B0',
      grassColor: '#F3DFBC', // Arena dorada al atardecer
      hillColor: '#29BFBF', // Bajos turquesa esmeralda
      waterColor: '#13799B', // Oceano caribe
      sunbeamColor: '#FFD69E',
      sunbeamOpacity: 0.09,
      showFireflies: false,
      showDayBirds: true,
    };
  }

  return {
    period: 'morning',
    isNight: false,
    backgroundHex: '#C2ECF8',
    fogNear: 32,
    fogFar: 74,
    ambientColor: '#FFF9EE',
    ambientIntensity: 0.84,
    sunColor: '#FFF5D6',
    sunIntensity: 1.45,
    sunPosition: [7, 12, -11],
    warmLampIntensity: 0.25,
    windowGlowHex: '#D8F5FF',
    grassColor: '#F7EBD3', // Arena coralina blanca
    hillColor: '#2ECECA', // Bajos cristalinos turquesa
    waterColor: '#1588AE', // Mar abierto
    sunbeamColor: '#FFF5D6',
    sunbeamOpacity: 0.08,
    showFireflies: false,
    showDayBirds: true,
  };
}

export function getCozyLightingPreset(
  scheme: ResolvedColorScheme,
  hour24: number = new Date().getHours(),
  biome: OfficeBiomeId = 'garden',
): CozyLightingPreset {
  if (biome === 'leonida_keys') {
    return getLeonidaKeysPreset(scheme, hour24);
  }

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
