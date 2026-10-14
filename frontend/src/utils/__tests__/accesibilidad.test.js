import { describe, it, expect, vi } from 'vitest';
import {
  OPCIONES_INICIALES, leerAccesibilidad, guardarAccesibilidad, aplicarAccesibilidad, comoBoton,
  cambiarOscuro, alCambiarOscuro, migrarModoOscuroAntiguo, CLASE_TEMA_PROPIO,
} from '../accesibilidad';

describe('leer / guardar accesibilidad', () => {
  it('sin nada guardado devuelve las opciones iniciales', () => {
    expect(leerAccesibilidad()).toEqual(OPCIONES_INICIALES);
  });
  it('guarda y vuelve a leer lo mismo', () => {
    const o = { ...OPCIONES_INICIALES, tamano: 130, oscuro: true, focoGrande: true };
    guardarAccesibilidad(o);
    expect(leerAccesibilidad()).toEqual(o);
  });
  it('un JSON roto o inválido no rompe: vuelve a los valores iniciales', () => {
    localStorage.setItem('inmobiliaria_accesibilidad', '{roto');
    expect(leerAccesibilidad()).toEqual(OPCIONES_INICIALES);
    localStorage.setItem('inmobiliaria_accesibilidad', '"texto"');
    expect(leerAccesibilidad()).toEqual(OPCIONES_INICIALES);
    localStorage.setItem('inmobiliaria_accesibilidad', 'null');
    expect(leerAccesibilidad()).toEqual(OPCIONES_INICIALES);
  });
  it('un tamaño que no existe vuelve a 100 y los booleanos inválidos a false', () => {
    localStorage.setItem('inmobiliaria_accesibilidad', JSON.stringify({ tamano: 999, oscuro: 'si', contraste: 1 }));
    const o = leerAccesibilidad();
    expect(o.tamano).toBe(100);
    expect(o.oscuro).toBe(false);
    expect(o.contraste).toBe(false);
  });
  it('si el almacenamiento falla no lanza errores', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('lleno'); });
    expect(() => guardarAccesibilidad(OPCIONES_INICIALES)).not.toThrow();
  });
});

describe('aplicarAccesibilidad', () => {
  it('tamaño normal no toca el estilo; los otros ponen el porcentaje', () => {
    aplicarAccesibilidad({ ...OPCIONES_INICIALES, tamano: 130 });
    expect(document.documentElement.style.fontSize).toBe('130%');
    aplicarAccesibilidad({ ...OPCIONES_INICIALES, tamano: 100 });
    expect(document.documentElement.style.fontSize).toBe('');
  });
  it('activa y desactiva las clases', () => {
    const r = document.documentElement;
    aplicarAccesibilidad({ ...OPCIONES_INICIALES, oscuro: true, contraste: true, espaciado: true });
    expect(r.classList.contains('a11y-oscuro')).toBe(true);
    expect(r.classList.contains('a11y-contraste')).toBe(true);
    expect(r.classList.contains('a11y-espaciado')).toBe(true);
    expect(r.classList.contains('a11y-foco-grande')).toBe(false);
    aplicarAccesibilidad(OPCIONES_INICIALES);
    expect(r.classList.contains('a11y-oscuro')).toBe(false);
    expect(r.classList.contains('a11y-contraste')).toBe(false);
  });
});

describe('comoBoton', () => {
  it('lo hace alcanzable con Tab y con rol de botón', () => {
    const p = comoBoton(() => {});
    expect(p.role).toBe('button');
    expect(p.tabIndex).toBe(0);
  });
  it('se activa con Enter y con Espacio, pero no con otras teclas', () => {
    const accion = vi.fn();
    const { onKeyDown } = comoBoton(accion);
    const el = {};
    const tecla = (key) => { const e = { key, target: el, currentTarget: el, preventDefault: vi.fn() }; onKeyDown(e); return e; };
    expect(tecla('Enter').preventDefault).toHaveBeenCalled();
    tecla(' ');
    tecla('a');
    tecla('Tab');
    expect(accion).toHaveBeenCalledTimes(2);
  });
  it('ignora teclas que vienen de un elemento interno (un input dentro del botón)', () => {
    const accion = vi.fn();
    const { onKeyDown } = comoBoton(accion);
    onKeyDown({ key: 'Enter', target: {}, currentTarget: {}, preventDefault: vi.fn() });
    expect(accion).not.toHaveBeenCalled();
  });
  it('permite agregar atributos extra', () => {
    expect(comoBoton(() => {}, { 'aria-expanded': true })['aria-expanded']).toBe(true);
  });
});

describe('modo oscuro único (filtro del panel vs. tema propio del mapa)', () => {
  const html = () => document.documentElement;

  it('el filtro de inversión se aplica en el panel de gestión', () => {
    aplicarAccesibilidad({ ...OPCIONES_INICIALES, oscuro: true });
    expect(html().classList.contains('a11y-oscuro')).toBe(true);
  });
  it('en la pantalla con tema propio (mapa) el filtro NO se aplica, aunque el modo oscuro esté activo', () => {
    html().classList.add(CLASE_TEMA_PROPIO);
    aplicarAccesibilidad({ ...OPCIONES_INICIALES, oscuro: true });
    expect(html().classList.contains('a11y-oscuro')).toBe(false);
  });
  it('al salir del mapa el filtro vuelve si el modo oscuro sigue activo', () => {
    html().classList.add(CLASE_TEMA_PROPIO);
    aplicarAccesibilidad({ ...OPCIONES_INICIALES, oscuro: true });
    html().classList.remove(CLASE_TEMA_PROPIO);
    aplicarAccesibilidad({ ...OPCIONES_INICIALES, oscuro: true });
    expect(html().classList.contains('a11y-oscuro')).toBe(true);
  });
  it('cambiarOscuro guarda, aplica y devuelve el nuevo valor', () => {
    expect(cambiarOscuro(true)).toBe(true);
    expect(leerAccesibilidad().oscuro).toBe(true);
    expect(html().classList.contains('a11y-oscuro')).toBe(true);
    expect(cambiarOscuro(false)).toBe(false);
    expect(leerAccesibilidad().oscuro).toBe(false);
    expect(html().classList.contains('a11y-oscuro')).toBe(false);
  });
  it('cambiarOscuro no pisa las otras opciones guardadas', () => {
    guardarAccesibilidad({ ...OPCIONES_INICIALES, tamano: 130, contraste: true });
    cambiarOscuro(true);
    expect(leerAccesibilidad()).toMatchObject({ tamano: 130, contraste: true, oscuro: true });
  });
  it('avisa el cambio a quien escucha, y se puede dejar de escuchar', () => {
    const avisos = [];
    const dejar = alCambiarOscuro((v) => avisos.push(v));
    cambiarOscuro(true);
    cambiarOscuro(false);
    dejar();
    cambiarOscuro(true);
    expect(avisos).toEqual([true, false]);
  });
  it('migrarModoOscuroAntiguo pasa el modo oscuro viejo del mapa al estado único y borra la clave vieja', () => {
    localStorage.setItem('delcastillo_dark_mode', 'true');
    migrarModoOscuroAntiguo();
    expect(leerAccesibilidad().oscuro).toBe(true);
    expect(localStorage.getItem('delcastillo_dark_mode')).toBeNull();
  });
  it('migrarModoOscuroAntiguo: si la clave vieja era "false" no lo enciende', () => {
    localStorage.setItem('delcastillo_dark_mode', 'false');
    migrarModoOscuroAntiguo();
    expect(leerAccesibilidad().oscuro).toBe(false);
    expect(localStorage.getItem('delcastillo_dark_mode')).toBeNull();
  });
  it('migrarModoOscuroAntiguo: sin clave vieja no toca nada', () => {
    guardarAccesibilidad({ ...OPCIONES_INICIALES, oscuro: true });
    migrarModoOscuroAntiguo();
    expect(leerAccesibilidad().oscuro).toBe(true);
  });
});
