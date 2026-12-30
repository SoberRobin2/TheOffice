import { describe, expect, it } from 'vitest';
import { detectHumanGateBarrier, parseMxnCurrency } from './jsf-helpers.js';

describe('jsf-helpers', () => {
  const keywords = ['iniciar sesion', 'contrasena', 'captcha', 'verificacion'];

  it('detecta barreras de login, 2FA y CAPTCHA por URL o texto sin acentos', () => {
    expect(
      detectHumanGateBarrier('https://portal.axa.com.mx/auth/login', 'Bienvenido', keywords)
        .blocked,
    ).toBe(true);

    expect(
      detectHumanGateBarrier(
        'https://portal.axa.com.mx/MotorWorksites/MenuInicio.jsf',
        'Favor de ingresar su contraseña y código de verificación',
        keywords,
      ).blocked,
    ).toBe(true);

    expect(
      detectHumanGateBarrier(
        'https://portal.axa.com.mx/MotorWorksites/Cotizador.jsf',
        'Completa el CAPTCHA para continuar',
        keywords,
      ).blocked,
    ).toBe(true);

    expect(
      detectHumanGateBarrier(
        'https://portal.axa.com.mx/MotorWorksites/Cotizador.jsf',
        'Cotizacion Autos - Selecciona marca y modelo',
        keywords,
      ).blocked,
    ).toBe(false);
  });

  it('parsea correctamente montos de moneda mexicana MXN', () => {
    expect(parseMxnCurrency('$12,450.50 MXN')).toBe(12450.5);
    expect(parseMxnCurrency('8,900')).toBe(8900);
    expect(parseMxnCurrency('$ 5,420.00')).toBe(5420);
    expect(parseMxnCurrency('sin monto')).toBeNull();
  });
});
