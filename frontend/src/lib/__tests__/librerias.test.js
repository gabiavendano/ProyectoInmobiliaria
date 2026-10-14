import { describe, it, expect } from 'vitest';
import L from '../librerias';
import html from '../../../index.html?raw';
import css from '../../index.css?raw';

describe('librerías propias (sin CDN)', () => {
  it('deja Leaflet disponible en window.L', () => {
    expect(window.L).toBe(L);
    expect(typeof window.L.map).toBe('function');
  });

  it('el plugin de agrupación de pines se enganchó a Leaflet', () => {
    expect(typeof window.L.markerClusterGroup).toBe('function');
  });

  it('index.html ya no carga nada desde servidores externos', () => {
    expect(html).not.toMatch(/unpkg\.com|cdnjs\.cloudflare|fonts\.googleapis|jsdelivr/);
  });

  it('index.css no importa estilos externos', () => {
    expect(css).not.toMatch(/@import\s+url\(['"]?https?:/);
  });
});
