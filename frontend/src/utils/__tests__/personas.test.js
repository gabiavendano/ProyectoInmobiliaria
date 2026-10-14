import { describe, it, expect } from 'vitest';
import { esUsuarioWeb, soloClientesReales, soloDigitos, fmtFecha, numeroWhatsApp } from '../personas';

describe('usuarios web vs clientes reales', () => {
  it('esUsuarioWeb detecta el DNI técnico USR-', () => {
    expect(esUsuarioWeb({ dniCuit: 'USR-14' })).toBe(true);
    expect(esUsuarioWeb({ dniCuit: 'usr-1' })).toBe(true);
    expect(esUsuarioWeb({ dniCuit: '20123456789' })).toBe(false);
    expect(esUsuarioWeb({})).toBe(false);
    expect(esUsuarioWeb(null)).toBe(false);
  });
  it('soloClientesReales saca los usuarios web', () => {
    const lista = [{ dniCuit: '1' }, { dniCuit: 'USR-2' }, { dniCuit: '3' }];
    expect(soloClientesReales(lista)).toEqual([{ dniCuit: '1' }, { dniCuit: '3' }]);
    expect(soloClientesReales()).toEqual([]);
  });
});

describe('formatos', () => {
  it('soloDigitos', () => {
    expect(soloDigitos('20-12.345.678-9')).toBe('20123456789');
    expect(soloDigitos(null)).toBe('');
  });
  it('fmtFecha pasa de ISO a dd/mm/aaaa', () => {
    expect(fmtFecha('2026-09-30')).toBe('30/09/2026');
    expect(fmtFecha('2026-09-30T10:20:00')).toBe('30/09/2026');
    expect(fmtFecha('')).toBe('');
    expect(fmtFecha(null)).toBe('');
    expect(fmtFecha('abc')).toBe('abc');
  });
});

describe('numeroWhatsApp', () => {
  it('celular con 0 y 15 → 549 + característica + número', () => {
    expect(numeroWhatsApp('0351 15-555-1234')).toBe('5493515551234');
  });
  it('ya en formato internacional', () => {
    expect(numeroWhatsApp('+54 9 351 555-1234')).toBe('5493515551234');
    expect(numeroWhatsApp('54 351 555 1234')).toBe('5493515551234');
  });
  it('10 dígitos sin prefijos', () => {
    expect(numeroWhatsApp('3515551234')).toBe('5493515551234');
    expect(numeroWhatsApp('(351) 555-1234')).toBe('5493515551234');
  });
  it('característica de 2 dígitos (Buenos Aires)', () => {
    expect(numeroWhatsApp('011 15 5555-1234')).toBe('5491155551234');
  });
  it('rechaza números que no parecen válidos', () => {
    expect(numeroWhatsApp('12345')).toBe('');
    expect(numeroWhatsApp('')).toBe('');
    expect(numeroWhatsApp(null)).toBe('');
    expect(numeroWhatsApp('abc')).toBe('');
  });
});
