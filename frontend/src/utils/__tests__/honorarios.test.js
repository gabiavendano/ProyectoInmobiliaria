import { describe, it, expect } from 'vitest';
import {
  ESCALA_LEY_9445, mesesEntre, baseYEscala, aplicarHonorarios, cambiarPorcentaje, cambiarMonto, totalHonorarios,
} from '../honorarios';

describe('ESCALA_LEY_9445', () => {
  it('tiene los porcentajes de la Ley 9.445', () => {
    expect(ESCALA_LEY_9445.venta).toMatchObject({ a: 3, b: 3 });
    expect(ESCALA_LEY_9445.loteo).toMatchObject({ a: 5, b: 5 });
    expect(ESCALA_LEY_9445.permuta).toMatchObject({ a: 3, b: 3 });
    expect(ESCALA_LEY_9445.alquiler).toMatchObject({ a: 0, b: 5 });
    expect(ESCALA_LEY_9445.temporada).toMatchObject({ a: 10, b: 10 });
  });
});

describe('mesesEntre', () => {
  it('cuenta los meses de un contrato', () => {
    expect(mesesEntre('2026-01-01', '2028-01-01')).toBe(24);
    expect(mesesEntre('2026-01-01', '2027-01-01')).toBe(12);
    expect(mesesEntre('2026-01-01', '2026-07-01')).toBe(6);
  });
  it('un período corto cuenta como 1 mes', () => {
    expect(mesesEntre('2026-01-01', '2026-01-10')).toBe(1);
  });
  it('devuelve 0 con datos faltantes o fechas invertidas', () => {
    expect(mesesEntre('', '2026-01-01')).toBe(0);
    expect(mesesEntre('2026-01-01', '')).toBe(0);
    expect(mesesEntre('2026-06-01', '2026-01-01')).toBe(0);
    expect(mesesEntre('2026-01-01', '2026-01-01')).toBe(0);
  });
});

describe('baseYEscala', () => {
  it('venta de una casa usa la escala de venta sobre el precio', () => {
    const r = baseYEscala('Venta', { venPrecio: '100000', venMoneda: 'USD' }, { tipoInmueble: 'Casa' });
    expect(r).toMatchObject({ clave: 'venta', base: 100000, moneda: 'USD' });
  });
  it('venta de un terreno usa la escala de loteos (5 %)', () => {
    const r = baseYEscala('Venta', { venPrecio: '50000' }, { tipoInmueble: 'Terreno' });
    expect(r.clave).toBe('loteo');
    expect(r.escala.a).toBe(5);
  });
  it('acepta coma decimal en los importes', () => {
    expect(baseYEscala('Venta', { venPrecio: '1000,50' }, {}).base).toBe(1000.5);
  });
  it('alquiler anual: base = canon × meses', () => {
    const r = baseYEscala('Alquiler Anual', { alqCanonMonto: '100000', alqCanonMoneda: 'ARS', alqFechaInicio: '2026-01-01', alqFechaFin: '2027-01-01' }, null);
    expect(r).toMatchObject({ clave: 'alquiler', base: 1200000, moneda: 'ARS' });
    expect(r.detalle).toMatch(/12 meses/);
  });
  it('alquiler de un solo mes habla en singular', () => {
    const r = baseYEscala('Alquiler Anual', { alqCanonMonto: '1000', alqFechaInicio: '2026-01-01', alqFechaFin: '2026-01-20' }, null);
    expect(r.detalle).toMatch(/1 mes /);
  });
  it('temporario usa el precio total de la estadía', () => {
    const r = baseYEscala('Temporario', { tempPrecioTotal: '200000', tempMoneda: 'ARS' }, null);
    expect(r).toMatchObject({ clave: 'temporada', base: 200000 });
  });
  it('permuta usa el valor de la propiedad', () => {
    const r = baseYEscala('Permuta', {}, { precio: 80000, moneda: 'USD' });
    expect(r).toMatchObject({ clave: 'permuta', base: 80000, moneda: 'USD' });
  });
  it('devuelve null para una pestaña desconocida', () => {
    expect(baseYEscala('Otra', {}, {})).toBeNull();
  });
  it('un importe inválido cuenta como 0', () => {
    expect(baseYEscala('Venta', { venPrecio: 'abc' }, {}).base).toBe(0);
  });
});

describe('aplicarHonorarios', () => {
  it('venta: calcula 3 % para cada parte', () => {
    const out = aplicarHonorarios({ venPrecio: '100000', venMoneda: 'USD' }, 'Venta', { tipoInmueble: 'Casa' });
    expect(out).toMatchObject({
      honBase: '100000', honParteAPorcentaje: '3', honParteBPorcentaje: '3',
      honParteAMonto: '3000', honParteBMonto: '3000', honMoneda: 'USD',
    });
    expect(out.honEscala).toMatch(/Venta/);
  });
  it('alquiler anual: 0 % al propietario y 5 % al locatario sobre el total', () => {
    const out = aplicarHonorarios(
      { alqCanonMonto: '100000', alqCanonMoneda: 'ARS', alqFechaInicio: '2026-01-01', alqFechaFin: '2027-01-01' }, 'Alquiler Anual', null);
    expect(out.honParteAMonto).toBe('0');
    expect(out.honParteBMonto).toBe('60000');
  });
  it('temporario: 10 % a cada parte', () => {
    const out = aplicarHonorarios({ tempPrecioTotal: '200000', tempMoneda: 'ARS' }, 'Temporario', null);
    expect(out.honParteAMonto).toBe('20000');
    expect(out.honParteBMonto).toBe('20000');
  });
  it('sin base todavía deja los montos vacíos', () => {
    const out = aplicarHonorarios({ venPrecio: '' }, 'Venta', {});
    expect(out.honParteAMonto).toBe('');
    expect(out.honParteBMonto).toBe('');
  });
  it('no pisa lo que se editó a mano', () => {
    const out = aplicarHonorarios({ venPrecio: '100000', honEditado: true, honParteAMonto: '999', honParteAPorcentaje: '1' }, 'Venta', {});
    expect(out.honParteAMonto).toBe('999');
    expect(out.honParteAPorcentaje).toBe('1');
    expect(out.honBase).toBe('100000');
  });
  it('con una pestaña desconocida devuelve el mismo formulario', () => {
    const form = { x: 1 };
    expect(aplicarHonorarios(form, 'Otra', {})).toBe(form);
  });
});

describe('cambiarPorcentaje y cambiarMonto', () => {
  it('cambiar el porcentaje recalcula el monto y marca como editado', () => {
    const out = cambiarPorcentaje({ honBase: '200000' }, 'B', '7');
    expect(out).toMatchObject({ honParteBPorcentaje: '7', honParteBMonto: '14000', honEditado: true });
  });
  it('porcentaje vacío o inválido deja el monto vacío', () => {
    expect(cambiarPorcentaje({ honBase: '200000' }, 'A', '').honParteAMonto).toBe('');
    expect(cambiarPorcentaje({ honBase: '200000' }, 'A', 'x').honParteAMonto).toBe('');
  });
  it('sin base no calcula monto', () => {
    expect(cambiarPorcentaje({}, 'A', '5').honParteAMonto).toBe('');
  });
  it('cambiar el monto recalcula el porcentaje', () => {
    const out = cambiarMonto({ honBase: '200000' }, 'A', '5000');
    expect(out).toMatchObject({ honParteAMonto: '5000', honParteAPorcentaje: '2.5', honEditado: true });
  });
  it('monto con coma decimal', () => {
    expect(cambiarMonto({ honBase: '1000' }, 'A', '50,5').honParteAPorcentaje).toBe('5.05');
  });
  it('sin base conserva el porcentaje anterior', () => {
    expect(cambiarMonto({ honParteAPorcentaje: '3' }, 'A', '100').honParteAPorcentaje).toBe('3');
  });
});

describe('totalHonorarios', () => {
  it('suma las dos partes', () => {
    expect(totalHonorarios({ honParteAMonto: '1000', honParteBMonto: '500' })).toBe(1500);
    expect(totalHonorarios({ honParteAMonto: '1000,50', honParteBMonto: '500' })).toBe(1500.5);
  });
  it('no cuenta las partes anuladas', () => {
    expect(totalHonorarios({ honParteAMonto: '1000', honParteBMonto: '500', honParteAEstado: 'Anulado' })).toBe(500);
    expect(totalHonorarios({ honParteAMonto: '1000', honParteBMonto: '500', honParteAEstado: 'Anulado', honParteBEstado: 'Anulado' })).toBe(0);
  });
  it('evita errores de punto flotante', () => {
    expect(totalHonorarios({ honParteAMonto: '0.1', honParteBMonto: '0.2' })).toBe(0.3);
  });
  it('formulario vacío = 0', () => {
    expect(totalHonorarios({})).toBe(0);
  });
});
