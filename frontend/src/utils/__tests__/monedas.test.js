import { describe, it, expect } from 'vitest';
import {
  MONEDAS, normalizarMoneda, simboloMoneda, nombreMoneda, nombreMonedaPlural, textoMonedaPdf, monedaDeContrato,
} from '../monedas';

describe('monedas', () => {
  it('el sistema maneja pesos, dólares y euros', () => {
    expect(MONEDAS.map(m => m.codigo)).toEqual(['ARS', 'USD', 'EUR']);
  });
  it('normalizarMoneda deja las válidas y manda lo demás a pesos', () => {
    expect(normalizarMoneda('USD')).toBe('USD');
    expect(normalizarMoneda('EUR')).toBe('EUR');
    expect(normalizarMoneda('BRL')).toBe('ARS');
    expect(normalizarMoneda('usd')).toBe('ARS');     // distingue mayúsculas: el backend manda el código exacto
    expect(normalizarMoneda('')).toBe('ARS');
    expect(normalizarMoneda(undefined)).toBe('ARS');
  });
  it('símbolos y nombres', () => {
    expect(simboloMoneda('ARS')).toBe('$');
    expect(simboloMoneda('USD')).toBe('U$S');
    expect(simboloMoneda('EUR')).toBe('€');
    expect(nombreMoneda('USD')).toBe('Dólares');
    expect(nombreMonedaPlural('EUR')).toBe('euros');
    expect(textoMonedaPdf('ARS')).toBe('Pesos (ARS)');
    expect(simboloMoneda('???')).toBe('$');
  });
  it('monedaDeContrato prioriza la del canon y luego la de la operación', () => {
    expect(monedaDeContrato({ alqCanonMoneda: 'EUR', monedaOperacion: 'USD' })).toBe('EUR');
    expect(monedaDeContrato({ monedaOperacion: 'USD' })).toBe('USD');
    expect(monedaDeContrato({})).toBe('ARS');
    expect(monedaDeContrato(null)).toBe('ARS');
  });
});
