import { describe, it, expect } from 'vitest';
import { paginar, paginasVisibles, TAMANIO_PAGINA } from '../paginacion';

const nums = (n) => Array.from({ length: n }, (_, i) => i + 1);

describe('paginar', () => {
  it('lista vacía: una página sin filas', () => {
    expect(paginar([])).toMatchObject({ items: [], total: 0, totalPaginas: 1, desde: 0, hasta: 0, pagina: 0 });
  });
  it('si entra todo en una página no recorta', () => {
    const r = paginar(nums(10));
    expect(r.items).toHaveLength(10);
    expect(r.totalPaginas).toBe(1);
  });
  it('corta de a TAMANIO_PAGINA y calcula el rango mostrado', () => {
    const r = paginar(nums(60), 1);
    expect(r.items[0]).toBe(TAMANIO_PAGINA + 1);
    expect(r).toMatchObject({ totalPaginas: 3, desde: 26, hasta: 50, total: 60 });
  });
  it('la última página puede tener menos filas', () => {
    const r = paginar(nums(60), 2);
    expect(r.items).toHaveLength(10);
    expect(r.hasta).toBe(60);
  });
  it('una página que ya no existe se corrige a la última', () => {
    expect(paginar(nums(30), 9).pagina).toBe(1);
    expect(paginar(nums(30), -3).pagina).toBe(0);
  });
  it('tolera valores inválidos', () => {
    expect(paginar(null).total).toBe(0);
    expect(paginar(nums(5), 'x', 0).items).toHaveLength(5);
  });
  it('respeta un tamaño propio', () => {
    expect(paginar(nums(10), 1, 4).items).toEqual([5, 6, 7, 8]);
  });
});

describe('paginasVisibles', () => {
  it('pocas páginas: todas', () => { expect(paginasVisibles(0, 3)).toEqual([0, 1, 2]); });
  it('muchas páginas: extremos, vecinas y puntos suspensivos', () => {
    expect(paginasVisibles(5, 12)).toEqual([0, '…', 4, 5, 6, '…', 11]);
    expect(paginasVisibles(0, 12)).toEqual([0, 1, '…', 11]);
    expect(paginasVisibles(11, 12)).toEqual([0, '…', 10, 11]);
  });
});
