import { describe, expect, it } from 'vitest';
import {
  computeAnalogClockAngles,
  getCozyLightingPreset,
  resolveDayPeriodFromHour,
} from './day-night.service';

describe('day-night.service', () => {
  it('clasifica correctamente manana, tarde y noche segun la hora local', () => {
    expect(resolveDayPeriodFromHour(9)).toBe('morning');
    expect(resolveDayPeriodFromHour(16)).toBe('afternoon');
    expect(resolveDayPeriodFromHour(22)).toBe('night');
    expect(resolveDayPeriodFromHour(3)).toBe('night');
    expect(() => resolveDayPeriodFromHour(25)).toThrow(/rango/i);
  });

  it('entrega iluminacion calida, luciernagas de noche y aves/rayos solares de dia', () => {
    const night = getCozyLightingPreset('dark', 11);
    expect(night.isNight).toBe(true);
    expect(night.warmLampIntensity).toBeGreaterThan(1.5);
    expect(night.showFireflies).toBe(true);
    expect(night.showDayBirds).toBe(false);

    const morning = getCozyLightingPreset('light', 10);
    expect(morning.isNight).toBe(false);
    expect(morning.period).toBe('morning');
    expect(morning.showFireflies).toBe(false);
    expect(morning.showDayBirds).toBe(true);

    const afternoon = getCozyLightingPreset('light', 16);
    expect(afternoon.isNight).toBe(false);
    expect(afternoon.period).toBe('afternoon');
    expect(afternoon.sunbeamOpacity).toBeGreaterThan(0.05);
  });

  it('calcula angulos horarios exactos para el reloj analogico de pared', () => {
    const noon = new Date(2026, 11, 9, 12, 0, 0, 0);
    const noonAngles = computeAnalogClockAngles(noon);
    expect(Math.abs(noonAngles.hourRad)).toBeCloseTo(0, 5);
    expect(Math.abs(noonAngles.minuteRad)).toBeCloseTo(0, 5);
    expect(Math.abs(noonAngles.secondRad)).toBeCloseTo(0, 5);

    const threeThirty = new Date(2026, 11, 9, 15, 30, 15, 0);
    const angles = computeAnalogClockAngles(threeThirty);
    // 15s = cuarto de vuelta en sentido horario (-PI/2)
    expect(angles.secondRad).toBeCloseTo(-Math.PI / 2, 4);
    // 30m 15s ~ media vuelta (-PI)
    expect(angles.minuteRad).toBeLessThan(-Math.PI);
    // 3h 30m ~ mas de un cuarto de vuelta (-PI/2)
    expect(angles.hourRad).toBeLessThan(-Math.PI / 2);
  });
});
