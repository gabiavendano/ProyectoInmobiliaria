import { describe, it, expect } from 'vitest';
import {
  OPERACIONES, etiquetaOperacion, etiquetaTipo, operacionesDe, ofreceOperacion, OPERACION_DE_TAB, esContenedor,
} from '../propiedad';

describe('propiedad', () => {
  it('etiquetaOperacion traduce los valores internos', () => {
    expect(etiquetaOperacion('AlquilerPermanente')).toBe('Alquiler Anual');
    expect(etiquetaOperacion('AlquilerTemporario')).toBe('Alquiler Temporario');
    expect(etiquetaOperacion('Venta')).toBe('Venta');
  });
  it('etiquetaOperacion deja pasar lo desconocido y tolera vacíos', () => {
    expect(etiquetaOperacion('Otra')).toBe('Otra');
    expect(etiquetaOperacion('')).toBe('');
    expect(etiquetaOperacion(undefined)).toBe('');
  });
  it('etiquetaTipo', () => {
    expect(etiquetaTipo('Cabana')).toBe('Cabaña');
    expect(etiquetaTipo('Galpan')).toBe('Galpón');
    expect(etiquetaTipo('Casa')).toBe('Casa');
    expect(etiquetaTipo(null)).toBe('');
  });
  it('operacionesDe junta la principal y las adicionales sin repetir ni nulos', () => {
    expect(operacionesDe({ tipoOperacion: 'Venta', operacionesAdicionales: ['AlquilerPermanente', 'Venta', null, 'AlquilerPermanente'] }))
      .toEqual(['Venta', 'AlquilerPermanente']);
    expect(operacionesDe({ tipoOperacion: 'Venta' })).toEqual(['Venta']);
    expect(operacionesDe({ operacionesAdicionales: ['Permuta'] })).toEqual(['Permuta']);
    expect(operacionesDe(null)).toEqual([]);
    expect(operacionesDe(undefined)).toEqual([]);
  });
  it('ofreceOperacion mira la principal y las adicionales', () => {
    const p = { tipoOperacion: 'Venta', operacionesAdicionales: ['AlquilerTemporario'] };
    expect(ofreceOperacion(p, 'Venta')).toBe(true);
    expect(ofreceOperacion(p, 'AlquilerTemporario')).toBe(true);
    expect(ofreceOperacion(p, 'Permuta')).toBe(false);
    expect(ofreceOperacion(null, 'Venta')).toBe(false);
  });
  it('cada pestaña de contrato apunta a una operación que existe', () => {
    const validas = OPERACIONES.map(([valor]) => valor);
    Object.values(OPERACION_DE_TAB).forEach(op => expect(validas).toContain(op));
    expect(OPERACION_DE_TAB['Temporario']).toBe('AlquilerTemporario');
  });
  it('esContenedor: complejo con unidades cargadas', () => {
    expect(esContenedor({ esComplejo: true, cantUnidades: 3 })).toBe(true);
    expect(esContenedor({ esComplejo: true, cantUnidades: '2' })).toBe(true);
    expect(esContenedor({ esComplejo: true, cantUnidades: 0 })).toBe(false);
    expect(esContenedor({ esComplejo: false, cantUnidades: 3 })).toBe(false);
    expect(esContenedor(null)).toBe(false);
  });
});
