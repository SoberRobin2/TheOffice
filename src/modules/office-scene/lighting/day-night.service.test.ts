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

  it('conserva intacto Jardin Boutique y entrega paleta costera turquesa en Leonida Keys', () => {
    const gardenNight = getCozyLightingPreset('dark', 11, 'garden');
    expect(gardenNight.isNight).toBe(true);
    expect(gardenNight.showFireflies).toBe(true);

    const keysMorning = getCozyLightingPreset('light', 10, 'leonida_keys');
    expect(keysMorning.isNight).toBe(false);
    expect(keysMorning.hillColor).toBe('#2ECECA'); // Bajos turquesa
    expect(keysMorning.grassColor).toBe('#F7EBD3'); // Arena coralina

    const keysSunset = getCozyLightingPreset('light', 17, 'leonida_keys');
    expect(keysSunset.period).toBe('afternoon');
    expect(keysSunset.backgroundHex).toBe('#F7C8A8'); // Atardecer coral Leonida

    const keysNight = getCozyLightingPreset('dark', 22, 'leonida_keys');
    expect(keysNight.isNight).toBe(true);
    expect(keysNight.showFireflies).toBe(false);
  });

  it('calcula angulos horarios exactos para el reloj analogico de pared', () => {
    const noon = new Date(2026, 11, 9, 12, 0, 0, 0);
    const noonAngles = computeAnalogClockAngles(noon);
    expect(Math.abs(noonAngles.hourRad)).toBeCloseTo(0, 5);
    expect(Math.abs(noonAngles.minuteRad)).toBeCloseTo(0, 5);
    expect(Math.abs(noonAngles.secondRad)).toBeCloseTo(0, 5);

    const threeThirty = new Date(2026, 11, 9, 15, 30, 15, 0);
    const angles = computeAnalogClockAngles(threeThirty);
    expect(angles.secondRad).toBeCloseTo(-Math.PI / 2, 4);
    expect(angles.minuteRad).toBeLessThan(-Math.PI);
    expect(angles.hourRad).toBeLessThan(-Math.PI / 2);
  });
});
