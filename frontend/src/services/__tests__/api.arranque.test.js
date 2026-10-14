import { describe, it, expect } from 'vitest';

// Va en un archivo propio: necesita ejecutar api.js desde cero y así no duplica los interceptores de los otros tests.
describe('arranque de api.js', () => {
  it('borra un token viejo que hubiera quedado en localStorage (versiones anteriores lo guardaban ahí)', async () => {
    localStorage.setItem('inmobiliaria_token', 'viejo');
    await import('../api');
    expect(localStorage.getItem('inmobiliaria_token')).toBeNull();
  });
});
