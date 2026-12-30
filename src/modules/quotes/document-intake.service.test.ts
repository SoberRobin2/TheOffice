import { describe, expect, it } from 'vitest';
import {
  decodeYearFromVin,
  extractVehicleDataFromText,
} from './document-intake.service';

describe('document-intake.service', () => {
  it('decodifica correctamente el año del vehiculo desde el 10mo caracter del NIV/VIN', () => {
    expect(decodeYearFromVin('3N1CN8AE1NL801234')).toBe(2022); // N = 2022
    expect(decodeYearFromVin('3VW2B7AJ5GM123456')).toBe(2016); // G = 2016
    expect(decodeYearFromVin('CORTO')).toBeNull();
    expect(decodeYearFromVin('3N1CN8AE1OL801234')).toBeNull(); // O no valida en VIN
  });

  it('extrae marca, submarca, año, version, VIN, placas, CP, uso y cobertura desde texto de tarjeta o WhatsApp', () => {
    const sample = `
      TARJETA DE CIRCULACION
      PROPIETARIO: Maria Lopez
      MARCA: NISSAN
      SUBMARCA: VERSA
      VERSION: Advance CVT
      NIV: 3N1CN8AE1NL801234
      PLACAS: ABC-123-D
      C.P.: 06700
      Cobertura amplia, pago semestral, uso plataforma Uber
    `;

    const result = extractVehicleDataFromText(sample);
    expect(result.vehicle.brand).toBe('NISSAN');
    expect(result.vehicle.model).toBe('VERSA');
    expect(result.vehicle.year).toBe(2022);
    expect(result.vehicle.version).toBe('Advance CVT');
    expect(result.vehicle.vin).toBe('3N1CN8AE1NL801234');
    expect(result.vehicle.plates).toBe('ABC-123-D');
    expect(result.vehicle.postalCode).toBe('06700');
    expect(result.vehicle.ownerName).toBe('Maria Lopez');
    expect(result.vehicle.usage).toBe('plataforma');
    expect(result.vehicle.coverage).toBe('amplia');
    expect(result.vehicle.paymentFrequency).toBe('semestral');
    expect(result.missingRequiredFields).toEqual([]);
  });

  it('reporta con precision los campos obligatorios faltantes cuando el texto es incompleto', () => {
    const result = extractVehicleDataFromText('Quiero cotizar un Mazda de uso particular');
    expect(result.vehicle.brand).toBe('MAZDA');
    expect(result.missingRequiredFields).toContain('submarca');
    expect(result.missingRequiredFields).toContain('año');
    expect(result.missingRequiredFields).toContain('codigo postal');
  });
});
