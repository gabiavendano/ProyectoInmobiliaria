import { describe, it, expect } from 'vitest';
import { validarNombre, validarUsuario } from '../texto';

describe('validarNombre', () => {
  it('acepta nombres normales, con acentos y espacios', () => {
    expect(validarNombre('María José')).toBe('');
    expect(validarNombre("O'Connor-Peña")).toBe('');
  });
  it('acepta vacío o nulo (la obligatoriedad se valida aparte)', () => {
    expect(validarNombre('')).toBe('');
    expect(validarNombre(null)).toBe('');
    expect(validarNombre(undefined)).toBe('');
  });
  it('rechaza < y > (intento de meter HTML o scripts)', () => {
    expect(validarNombre('<script>alert(1)</script>')).toMatch(/no puede contener/);
    expect(validarNombre('Ana>')).not.toBe('');
  });
  it('rechaza caracteres de control (saltos de línea, tabulaciones, NUL, DEL)', () => {
    expect(validarNombre('Ana\nPérez')).not.toBe('');
    expect(validarNombre('Ana\tPérez')).not.toBe('');
    expect(validarNombre('Ana\u0000')).not.toBe('');
    expect(validarNombre('Ana\u007f')).not.toBe('');
  });
  it('usa el nombre del campo en el mensaje', () => {
    expect(validarNombre('<', 'apellido')).toBe('El apellido no puede contener los símbolos < ni >.');
    expect(validarNombre('<')).toMatch(/^El nombre/);
  });
});

describe('validarUsuario', () => {
  it('acepta usuarios y correos válidos', () => {
    expect(validarUsuario('pruebas@gmail.com')).toBe('');
    expect(validarUsuario('gabi.avendano_01')).toBe('');
    expect(validarUsuario('a+b-c@x.com')).toBe('');
  });
  it('ignora espacios al principio y al final', () => {
    expect(validarUsuario('  abc  ')).toBe('');
  });
  it('rechaza menos de 3 y más de 100 caracteres', () => {
    expect(validarUsuario('ab')).not.toBe('');
    expect(validarUsuario('a'.repeat(100))).toBe('');
    expect(validarUsuario('a'.repeat(101))).not.toBe('');
  });
  it('rechaza espacios internos y símbolos peligrosos', () => {
    expect(validarUsuario('con espacio')).not.toBe('');
    expect(validarUsuario('<script>')).not.toBe('');
    expect(validarUsuario("admin'--")).not.toBe('');
    expect(validarUsuario('a;b')).not.toBe('');
    expect(validarUsuario('ñandú')).not.toBe('');
  });
  it('rechaza vacío o nulo', () => {
    expect(validarUsuario('')).not.toBe('');
    expect(validarUsuario(null)).not.toBe('');
  });
});
