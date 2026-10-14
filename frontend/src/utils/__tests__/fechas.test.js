import { describe, it, expect } from 'vitest';
import { nochesEntreFechas } from '../fechas';

describe('nochesEntreFechas', () => {
  it('cuenta las noches entre check-in y check-out', () => {
    expect(nochesEntreFechas('2026-10-01', '2026-10-08')).toBe(7);
    expect(nochesEntreFechas('2026-10-01', '2026-10-02')).toBe(1);
  });
  it('funciona cruzando meses y años', () => {
    expect(nochesEntreFechas('2026-01-30', '2026-02-02')).toBe(3);
    expect(nochesEntreFechas('2026-12-30', '2027-01-02')).toBe(3);
  });
  it('respeta los años bisiestos', () => {
    expect(nochesEntreFechas('2028-02-28', '2028-03-01')).toBe(2);
    expect(nochesEntreFechas('2026-02-28', '2026-03-01')).toBe(1);
  });
  it('devuelve 0 si falta una fecha, son iguales o la salida es anterior', () => {
    expect(nochesEntreFechas('', '2026-10-08')).toBe(0);
    expect(nochesEntreFechas('2026-10-01', '')).toBe(0);
    expect(nochesEntreFechas(undefined, undefined)).toBe(0);
    expect(nochesEntreFechas('2026-10-05', '2026-10-05')).toBe(0);
    expect(nochesEntreFechas('2026-10-08', '2026-10-01')).toBe(0);
  });
});
