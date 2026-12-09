import { describe, expect, it } from 'vitest';
import { getCozyLightingPreset, resolveDayPeriodFromHour } from './day-night.service';

describe('day-night.service', () => {
  it('clasifica correctamente manana, tarde y noche segun la hora local', () => {
    expect(resolveDayPeriodFromHour(9)).toBe('morning');
    expect(resolveDayPeriodFromHour(16)).toBe('afternoon');
    expect(resolveDayPeriodFromHour(22)).toBe('night');
    expect(resolveDayPeriodFromHour(3)).toBe('night');
    expect(() => resolveDayPeriodFromHour(25)).toThrow(/rango/i);
  });

  it('entrega iluminacion calida de lampara en modo noche y luz solar en dia', () => {
    const night = getCozyLightingPreset('dark', 11);
    expect(night.isNight).toBe(true);
    expect(night.warmLampIntensity).toBeGreaterThan(1.5);

    const morning = getCozyLightingPreset('light', 10);
    expect(morning.isNight).toBe(false);
    expect(morning.period).toBe('morning');

    const afternoon = getCozyLightingPreset('light', 16);
    expect(afternoon.isNight).toBe(false);
    expect(afternoon.period).toBe('afternoon');
  });
});
