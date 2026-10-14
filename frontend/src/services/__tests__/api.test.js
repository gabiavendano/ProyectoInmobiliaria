import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios, { AxiosError } from 'axios';
import { API_BASE } from '../../config';
import { marcarSesion, haySesion, limpiarSesion, apiFetch, cerrarSesion } from '../api';

beforeEach(() => { localStorage.clear(); });

describe('marca de sesión (no guarda ningún token)', () => {
  it('marcar / consultar / limpiar', () => {
    expect(haySesion()).toBe(false);
    marcarSesion();
    expect(haySesion()).toBe(true);
    limpiarSesion();
    expect(haySesion()).toBe(false);
  });
  it('si el almacenamiento falla, no lanza errores', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado'); });
    expect(haySesion()).toBe(false);
    expect(() => marcarSesion()).not.toThrow();
  });
});

describe('seguridad de las llamadas (cookie + anti-CSRF)', () => {
  it('axios envía cookies y el header X-Requested-With', () => {
    expect(axios.defaults.withCredentials).toBe(true);
    expect(axios.defaults.headers.common['X-Requested-With']).toBe('XMLHttpRequest');
  });
  it('apiFetch pide a la API con credenciales y el header anti-CSRF', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    await apiFetch('/auth/me', { method: 'GET' });
    const [url, opciones] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE}/auth/me`);
    expect(opciones.credentials).toBe('include');
    expect(opciones.headers['X-Requested-With']).toBe('XMLHttpRequest');
    vi.unstubAllGlobals();
  });
  it('apiFetch conserva headers propios sin perder el anti-CSRF', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    await apiFetch('/x', { headers: { 'Content-Type': 'application/json' } });
    const h = fetchMock.mock.calls[0][1].headers;
    expect(h['Content-Type']).toBe('application/json');
    expect(h['X-Requested-With']).toBe('XMLHttpRequest');
    vi.unstubAllGlobals();
  });
});

describe('cerrarSesion', () => {
  it('pide al servidor cerrar y limpia la marca local', async () => {
    marcarSesion();
    const post = vi.spyOn(axios, 'post').mockResolvedValue({});
    await cerrarSesion();
    expect(post).toHaveBeenCalledWith(`${API_BASE}/auth/logout`);
    expect(haySesion()).toBe(false);
  });
  it('si no hay conexión igual cierra la sesión localmente', async () => {
    marcarSesion();
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('sin red'));
    await cerrarSesion();
    expect(haySesion()).toBe(false);
  });
});

describe('respuesta 401 (sesión vencida)', () => {
  // adaptador falso: responde con el estado indicado sin tocar la red
  const responder = (status) => async (config) => {
    throw new AxiosError('fallo', 'ERR_BAD_REQUEST', config, null, { status, data: {}, config, headers: {}, statusText: '' });
  };

  it('limpia la sesión y avisa a la app', async () => {
    marcarSesion();
    const alExpirar = vi.fn();
    window.addEventListener('auth-expired', alExpirar);
    await expect(axios.get('/api/propiedades', { adapter: responder(401) })).rejects.toBeTruthy();
    window.removeEventListener('auth-expired', alExpirar);
    expect(alExpirar).toHaveBeenCalledTimes(1);
    expect(haySesion()).toBe(false);
  });
  it('un 401 del login NO cierra la sesión (es solo "clave incorrecta")', async () => {
    marcarSesion();
    const alExpirar = vi.fn();
    window.addEventListener('auth-expired', alExpirar);
    await expect(axios.post('/api/auth/login', {}, { adapter: responder(401) })).rejects.toBeTruthy();
    window.removeEventListener('auth-expired', alExpirar);
    expect(alExpirar).not.toHaveBeenCalled();
    expect(haySesion()).toBe(true);
  });
  it('otros errores (403, 500) no cierran la sesión', async () => {
    marcarSesion();
    const alExpirar = vi.fn();
    window.addEventListener('auth-expired', alExpirar);
    await expect(axios.get('/api/finanzas', { adapter: responder(403) })).rejects.toBeTruthy();
    await expect(axios.get('/api/finanzas', { adapter: responder(500) })).rejects.toBeTruthy();
    window.removeEventListener('auth-expired', alExpirar);
    expect(alExpirar).not.toHaveBeenCalled();
    expect(haySesion()).toBe(true);
  });
});

describe('rutas de la API', () => {
  const capturar = async (fn) => {
    let cfg;
    const adapter = async (config) => { cfg = config; return { data: {}, status: 200, statusText: 'OK', headers: {}, config }; };
    const original = axios.defaults.adapter;
    axios.defaults.adapter = adapter;
    try { await fn(); } finally { axios.defaults.adapter = original; }
    return cfg;
  };

  it('las llamadas llevan cookie y el header anti-CSRF', async () => {
    const { getPropiedades } = await import('../api');
    const cfg = await capturar(() => getPropiedades());
    expect(cfg.withCredentials).toBe(true);
    expect(cfg.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    expect(cfg.url).toBe(`${API_BASE}/propiedades`);
  });
  it('registrarCobro usa la ruta de cobranza del contrato', async () => {
    const { registrarCobro } = await import('../api');
    const cfg = await capturar(() => registrarCobro(12, { concepto: 'Seña de estadía' }));
    expect(cfg.method).toBe('post');
    expect(cfg.url).toBe(`${API_BASE}/finanzas/cobranza/contratos/12/cobro`);
  });
  it('anularCobro manda el motivo', async () => {
    const { anularCobro } = await import('../api');
    const cfg = await capturar(() => anularCobro(5, 'error de carga'));
    expect(cfg.method).toBe('patch');
    expect(cfg.url).toBe(`${API_BASE}/finanzas/cobranza/liquidaciones/5/anular`);
    expect(JSON.parse(cfg.data)).toEqual({ motivo: 'error de carga' });
  });
  it('buscarInquilinoContrato codifica el nombre en la URL', async () => {
    const { buscarInquilinoContrato } = await import('../api');
    const cfg = await capturar(() => buscarInquilinoContrato(3, 'Juan Pérez/Ñ'));
    expect(cfg.url).toBe(`${API_BASE}/inquilinos-contratos/propiedad/3/${encodeURIComponent('Juan Pérez/Ñ')}`);
  });
  it('getOcupacionPropiedad solo manda "excluir" si se indica', async () => {
    const { getOcupacionPropiedad } = await import('../api');
    expect((await capturar(() => getOcupacionPropiedad(4))).params).toEqual({});
    expect((await capturar(() => getOcupacionPropiedad(4, 9))).params).toEqual({ excluir: 9 });
  });
});
