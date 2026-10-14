import { describe, it, expect } from 'vitest';
import { validarContrasena, MIN_CONTRASENA } from '../contrasena';

describe('validarContrasena', () => {
  it('acepta una contraseña que cumple todo', () => {
    expect(validarContrasena('Abcdef12')).toBe('');
    expect(validarContrasena('Contraseña1')).toBe('');
  });
  it('exige el largo mínimo', () => {
    expect(MIN_CONTRASENA).toBe(8);
    expect(validarContrasena('Ab1cdef')).toMatch(/al menos 8 caracteres/);
    expect(validarContrasena('')).toMatch(/al menos 8 caracteres/);
    expect(validarContrasena(null)).toMatch(/al menos 8 caracteres/);
  });
  it('rechaza más de 72 caracteres (límite de BCrypt)', () => {
    expect(validarContrasena('Aa1' + 'x'.repeat(69))).toBe('');      // 72 justos
    expect(validarContrasena('Aa1' + 'x'.repeat(70))).toMatch(/demasiado larga/);
  });
  it('exige minúscula, mayúscula y número', () => {
    expect(validarContrasena('ABCDEF12')).toMatch(/minúscula/);
    expect(validarContrasena('abcdef12')).toMatch(/mayúscula/);
    expect(validarContrasena('Abcdefgh')).toMatch(/número/);
  });
  it('rechaza una contraseña igual al usuario (sin importar mayúsculas)', () => {
    expect(validarContrasena('Abcd1234', 'abcd1234')).toMatch(/igual al usuario/);
    expect(validarContrasena('Abcd1234', '  ABCD1234 ')).toMatch(/igual al usuario/);
    expect(validarContrasena('Abcd1234', 'otro')).toBe('');
  });
});
