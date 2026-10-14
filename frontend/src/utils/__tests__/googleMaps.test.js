import { describe, it, expect } from 'vitest';
import { validarLinkGoogleMaps, coordenadasDeLink } from '../googleMaps';

describe('validarLinkGoogleMaps', () => {
  it('vacío es válido (el campo es opcional)', () => {
    expect(validarLinkGoogleMaps('')).toEqual({ ok: true, link: '', error: '' });
    expect(validarLinkGoogleMaps(null).ok).toBe(true);
  });
  it('acepta enlaces https de Google Maps', () => {
    expect(validarLinkGoogleMaps('https://maps.app.goo.gl/abc123').ok).toBe(true);
    expect(validarLinkGoogleMaps('https://www.google.com/maps/place/Villa+Carlos+Paz').ok).toBe(true);
    expect(validarLinkGoogleMaps('https://maps.google.com/?q=-31.4,-64.1').ok).toBe(true);
    expect(validarLinkGoogleMaps('https://www.google.com.ar/maps/@-31.4,-64.1,15z').ok).toBe(true);
    expect(validarLinkGoogleMaps('https://goo.gl/maps/abc').ok).toBe(true);
  });
  it('limpia los espacios de los extremos', () => {
    expect(validarLinkGoogleMaps('  https://maps.app.goo.gl/abc  ').link).toBe('https://maps.app.goo.gl/abc');
  });
  it('rechaza http (sin cifrado) y esquemas peligrosos', () => {
    expect(validarLinkGoogleMaps('http://www.google.com/maps').ok).toBe(false);
    expect(validarLinkGoogleMaps('javascript:alert(1)').ok).toBe(false);
    expect(validarLinkGoogleMaps('data:text/html,<script>alert(1)</script>').ok).toBe(false);
  });
  it('rechaza otras webs, incluso las que imitan a Google', () => {
    expect(validarLinkGoogleMaps('https://evil.com/maps').error).toMatch(/no es de Google Maps/);
    expect(validarLinkGoogleMaps('https://maps.google.com.evil.com/').ok).toBe(false);
    expect(validarLinkGoogleMaps('https://google.com.evil.com/maps').ok).toBe(false);
  });
  it('rechaza enlaces de Google que no son de Maps', () => {
    expect(validarLinkGoogleMaps('https://www.google.com/search?q=x').error).toMatch(/no de Maps/);
    expect(validarLinkGoogleMaps('https://goo.gl/abc').ok).toBe(false);
  });
  it('rechaza usuario y contraseña dentro del enlace', () => {
    expect(validarLinkGoogleMaps('https://user:pw@maps.google.com/').ok).toBe(false);
  });
  it('rechaza texto suelto, espacios internos y enlaces larguísimos', () => {
    expect(validarLinkGoogleMaps('hola').ok).toBe(false);
    expect(validarLinkGoogleMaps('https://maps.app.goo.gl/a b').error).toMatch(/espacios/);
    expect(validarLinkGoogleMaps('https://maps.app.goo.gl/' + 'a'.repeat(500)).error).toMatch(/demasiado largo/);
  });
});

describe('coordenadasDeLink', () => {
  it('lee @lat,lng', () => {
    expect(coordenadasDeLink('https://www.google.com/maps/@-31.4201,-64.1888,15z')).toEqual({ lat: -31.4201, lng: -64.1888 });
  });
  it('lee !3dlat!4dlng', () => {
    expect(coordenadasDeLink('https://www.google.com/maps/place/x/data=!3d-31.42!4d-64.18')).toEqual({ lat: -31.42, lng: -64.18 });
  });
  it('lee ?q=lat,lng', () => {
    expect(coordenadasDeLink('https://maps.google.com/?q=-31.42,-64.18')).toEqual({ lat: -31.42, lng: -64.18 });
  });
  it('descarta coordenadas fuera de rango y enlaces sin coordenadas', () => {
    expect(coordenadasDeLink('https://www.google.com/maps/@95.1234,10.5678,15z')).toBeNull();
    expect(coordenadasDeLink('https://maps.app.goo.gl/abc')).toBeNull();
    expect(coordenadasDeLink(null)).toBeNull();
  });
});
