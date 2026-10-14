import { describe, it, expect, vi } from 'vitest';
import { mesesReferencia, calcularPorIndices, calcularPorVariaciones, parsearSerie, obtenerIpc, SERIE_IPC } from '../ajuste';

describe('mesesReferencia', () => {
  it('devuelve el rango de meses previo al ajuste', () => {
    expect(mesesReferencia('2026-09', 12)).toEqual({ desde: '2025-08', hasta: '2026-08' });
    expect(mesesReferencia('2026-03', 3)).toEqual({ desde: '2025-11', hasta: '2026-02' });
  });
});

describe('calcularPorIndices', () => {
  it('nuevo alquiler = actual × (índice final ÷ inicial)', () => {
    const r = calcularPorIndices(100000, 200, 230);
    expect(r.coeficiente).toBeCloseTo(1.15, 10);
    expect(r.variacionPct).toBeCloseTo(15, 8);
    expect(r.nuevo).toBe(115000);
    expect(r.diferencia).toBe(15000);
  });
  it('acepta textos numéricos', () => {
    expect(calcularPorIndices('100000', '100', '110').nuevo).toBe(110000);
  });
  it('si el índice baja, el alquiler baja', () => {
    expect(calcularPorIndices(100000, 200, 190).diferencia).toBe(-5000);
  });
  it('devuelve null con datos que no sirven', () => {
    expect(calcularPorIndices(0, 100, 110)).toBeNull();
    expect(calcularPorIndices(100000, 0, 110)).toBeNull();
    expect(calcularPorIndices(100000, 100, -1)).toBeNull();
    expect(calcularPorIndices('x', 100, 110)).toBeNull();
    expect(calcularPorIndices(100000, undefined, 110)).toBeNull();
  });
});

describe('calcularPorVariaciones', () => {
  it('compone las variaciones (no las suma)', () => {
    const r = calcularPorVariaciones(100000, [10, 10]);
    expect(r.nuevo).toBe(121000);          // 100000 × 1,1 × 1,1  (y no 120000)
    expect(r.variacionPct).toBeCloseTo(21, 8);
  });
  it('una sola variación', () => {
    expect(calcularPorVariaciones(50000, [2.5]).nuevo).toBe(51250);
  });
  it('devuelve null con lista vacía, datos inválidos o alquiler 0', () => {
    expect(calcularPorVariaciones(100000, [])).toBeNull();
    expect(calcularPorVariaciones(100000, null)).toBeNull();
    expect(calcularPorVariaciones(100000, [3, 'x'])).toBeNull();
    expect(calcularPorVariaciones(0, [3])).toBeNull();
  });
});

describe('parsearSerie', () => {
  it('convierte la respuesta de datos.gob.ar en { "AAAA-MM": valor }', () => {
    const json = { data: [['2026-01-01', 100], ['2026-02-01', '103.5'], ['2026-03-01', null], ['2026-04-01', 'abc'], null] };
    expect(parsearSerie(json)).toEqual({ '2026-01': 100, '2026-02': 103.5 });
  });
  it('respuesta vacía o rara = objeto vacío', () => {
    expect(parsearSerie(null)).toEqual({});
    expect(parsearSerie({})).toEqual({});
    expect(parsearSerie({ data: 'x' })).toEqual({});
  });
});

describe('obtenerIpc', () => {
  it('pide la serie del INDEC y devuelve los valores', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [['2026-01-01', 100]] }) });
    const r = await obtenerIpc('2025-08', '2026-08', { fetchFn });
    expect(r).toEqual({ '2026-01': 100 });
    const url = fetchFn.mock.calls[0][0];
    expect(url).toContain(SERIE_IPC);
    expect(url).toContain('start_date=2025-08');
    expect(url).toContain('end_date=2026-08');
  });
  it('lanza error si el servidor responde mal', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    await expect(obtenerIpc('2025-08', '2026-08', { fetchFn })).rejects.toThrow('HTTP 500');
  });
  it('lanza error si no hay red', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error('network'));
    await expect(obtenerIpc('2025-08', '2026-08', { fetchFn })).rejects.toThrow('network');
  });
});
