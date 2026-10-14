import { describe, it, expect } from 'vitest';
import {
  fmtMonto, pad2, hoyIso, mesActual, fechaVencimiento, difMeses, sumarMeses, nombreMes, diasEntre,
  calcularCobro, esAlquilerMes, estadoMes, etiquetaCobro,
} from '../finanzas';

describe('formato y fechas', () => {
  it('fmtMonto usa formato argentino con el símbolo de la moneda', () => {
    expect(fmtMonto(1234.5)).toBe('$ 1.234,50');
    expect(fmtMonto(1234.5, 'USD')).toBe('US$ 1.234,50');
    expect(fmtMonto(1234.5, 'EUR')).toBe('€ 1.234,50');
    expect(fmtMonto(0)).toBe('$ 0,00');
    expect(fmtMonto(null)).toBe('$ 0,00');
    expect(fmtMonto('abc')).toBe('$ 0,00');
    expect(fmtMonto(1000000)).toBe('$ 1.000.000,00');
  });
  it('pad2', () => {
    expect(pad2(5)).toBe('05');
    expect(pad2(12)).toBe('12');
  });
  it('hoyIso y mesActual tienen el formato correcto', () => {
    expect(hoyIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(mesActual()).toMatch(/^\d{4}-\d{2}$/);
    expect(hoyIso().startsWith(mesActual())).toBe(true);
  });
  it('fechaVencimiento acota el día al largo del mes', () => {
    expect(fechaVencimiento('2026-09')).toBe('2026-09-10');
    expect(fechaVencimiento('2026-02', 31)).toBe('2026-02-28');
    expect(fechaVencimiento('2028-02', 30)).toBe('2028-02-29');
    expect(fechaVencimiento('2026-04', 31)).toBe('2026-04-30');
    expect(fechaVencimiento('2026-09', 0)).toBe('2026-09-10');
  });
  it('difMeses', () => {
    expect(difMeses('2026-01', '2026-09')).toBe(8);
    expect(difMeses('2026-09', '2026-01')).toBe(-8);
    expect(difMeses('2025-11', '2026-02')).toBe(3);
    expect(difMeses('2026-05', '2026-05')).toBe(0);
  });
  it('sumarMeses cruza años en ambos sentidos', () => {
    expect(sumarMeses('2026-11', 3)).toBe('2027-02');
    expect(sumarMeses('2026-01', -1)).toBe('2025-12');
    expect(sumarMeses('2026-05', 0)).toBe('2026-05');
    expect(sumarMeses('2026-01', 24)).toBe('2028-01');
  });
  it('nombreMes', () => {
    expect(nombreMes('2026-09')).toBe('Septiembre 2026');
    expect(nombreMes('2027-01')).toBe('Enero 2027');
    expect(nombreMes('')).toBe('');
    expect(nombreMes(null)).toBe('');
  });
  it('diasEntre', () => {
    expect(diasEntre('2026-01-01', '2026-01-31')).toBe(30);
    expect(diasEntre('2026-02-28', '2026-03-01')).toBe(1);
    expect(diasEntre('2026-03-01', '2026-02-28')).toBe(-1);
  });
});

describe('calcularCobro', () => {
  const base = { base: 100000, vencimiento: '2026-09-10', tasaMora: 0.001, pctHonorarios: 5 };

  it('en término: sin mora, honorarios sobre el alquiler', () => {
    const r = calcularCobro({ ...base, fechaPago: '2026-09-10' });
    expect(r).toEqual({ dias: 0, mora: 0, total: 100000, hon: 5000, neto: 95000 });
  });
  it('con atraso: mora = días × tasa × alquiler', () => {
    const r = calcularCobro({ ...base, fechaPago: '2026-09-20' });
    expect(r.dias).toBe(10);
    expect(r.mora).toBe(1000);
    expect(r.total).toBe(101000);
    expect(r.hon).toBe(5000);
    expect(r.neto).toBe(96000);
  });
  it('co-corretaje divide los honorarios a la mitad', () => {
    const r = calcularCobro({ ...base, fechaPago: '2026-09-10', coCorretaje: true });
    expect(r.hon).toBe(2500);
    expect(r.neto).toBe(97500);
  });
  it('si la mora es de la inmobiliaria se suma a sus honorarios', () => {
    const r = calcularCobro({ ...base, fechaPago: '2026-09-20', moraInmobiliaria: true });
    expect(r.hon).toBe(6000);
    expect(r.neto).toBe(95000);
  });
  it('sin fecha de pago o de vencimiento no hay mora', () => {
    expect(calcularCobro({ ...base, fechaPago: '' }).dias).toBe(0);
    expect(calcularCobro({ ...base, fechaPago: '2026-09-20', vencimiento: '' }).dias).toBe(0);
  });
  it('datos vacíos o inválidos no rompen (todo 0)', () => {
    expect(calcularCobro({})).toEqual({ dias: 0, mora: 0, total: 0, hon: 0, neto: 0 });
    expect(calcularCobro({ base: 'abc' }).total).toBe(0);
  });
});

describe('estadoMes y etiquetaCobro', () => {
  const c = (extra) => ({ idLiquidacion: 1, contrato: { idOperacion: 7 }, mesAnoLiquidado: '2026-09', montoAlquilerBase: 0, montoAlquilerMes: 100000, ...extra });

  it('esAlquilerMes: sin concepto o "Alquiler" es alquiler; la seña no', () => {
    expect(esAlquilerMes({})).toBe(true);
    expect(esAlquilerMes({ concepto: 'Alquiler' })).toBe(true);
    expect(esAlquilerMes({ concepto: 'Seña de estadía' })).toBe(false);
  });
  it('un mes cobrado en dos pagos queda completo', () => {
    const e = estadoMes([c({ idLiquidacion: 1, montoAlquilerBase: 60000 }), c({ idLiquidacion: 2, montoAlquilerBase: 40000 })], 7, '2026-09');
    expect(e).toMatchObject({ pagado: 100000, esperado: 100000, saldo: 0, completo: true });
    expect(e.cobros).toHaveLength(2);
  });
  it('un pago parcial deja saldo pendiente', () => {
    const e = estadoMes([c({ montoAlquilerBase: 60000 })], 7, '2026-09');
    expect(e).toMatchObject({ pagado: 60000, saldo: 40000, completo: false });
  });
  it('ignora cobros anulados, de otro contrato, de otro mes y conceptos que no son alquiler', () => {
    const lista = [
      c({ idLiquidacion: 1, montoAlquilerBase: 100000, anulada: true }),
      c({ idLiquidacion: 2, montoAlquilerBase: 100000, contrato: { idOperacion: 8 } }),
      c({ idLiquidacion: 3, montoAlquilerBase: 100000, mesAnoLiquidado: '2026-08' }),
      c({ idLiquidacion: 4, montoAlquilerBase: 100000, concepto: 'Seña de estadía' }),
    ];
    const e = estadoMes(lista, 7, '2026-09', 50000);
    expect(e).toMatchObject({ pagado: 0, esperado: 50000, saldo: 50000, completo: false });
  });
  it('sin cobros usa el importe esperado por defecto', () => {
    expect(estadoMes([], 7, '2026-09', 85000)).toMatchObject({ esperado: 85000, saldo: 85000, completo: false });
    expect(estadoMes([], 7, '2026-09')).toMatchObject({ esperado: 0, saldo: 0, completo: false });
  });
  it('etiquetaCobro describe el concepto como el servidor', () => {
    expect(etiquetaCobro({ concepto: 'Seña de estadía' })).toBe('Seña de estadía');
    expect(etiquetaCobro({ mesAnoLiquidado: '2026-09' })).toBe('Alquiler Septiembre 2026');
    expect(etiquetaCobro({ mesAnoLiquidado: '2026-09', pagoParcial: true, saldoAlquilerPendiente: 40000 })).toBe('Pago a cuenta de alquiler Septiembre 2026');
    expect(etiquetaCobro({ mesAnoLiquidado: '2026-09', pagoParcial: true, saldoAlquilerPendiente: 0 })).toBe('Saldo de alquiler Septiembre 2026');
  });
});
