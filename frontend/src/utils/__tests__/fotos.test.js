import { describe, it, expect } from 'vitest';
import { urlFoto, fotosPublicas, FOTO_POR_DEFECTO } from '../fotos';
import { API_ORIGIN } from '../../config';

describe('fotos', () => {
  it('urlFoto completa las rutas relativas con el origen de la API', () => {
    expect(urlFoto('/api/archivos/fotos/3/abc.jpg')).toBe(`${API_ORIGIN}/api/archivos/fotos/3/abc.jpg`);
  });
  it('urlFoto deja intactas las direcciones completas y los valores raros', () => {
    expect(urlFoto('https://ejemplo.com/a.jpg')).toBe('https://ejemplo.com/a.jpg');
    expect(urlFoto(undefined)).toBeUndefined();
    expect(urlFoto(null)).toBeNull();
  });
  it('fotosPublicas devuelve la imagen de relleno si no hay fotos', () => {
    expect(fotosPublicas([])).toEqual([FOTO_POR_DEFECTO]);
    expect(fotosPublicas(null)).toEqual([FOTO_POR_DEFECTO]);
    expect(fotosPublicas([null, '', undefined])).toEqual([FOTO_POR_DEFECTO]);
  });
  it('fotosPublicas convierte y filtra la lista', () => {
    expect(fotosPublicas([null, '/a.jpg', 'https://x/b.jpg'])).toEqual([`${API_ORIGIN}/a.jpg`, 'https://x/b.jpg']);
  });
});
