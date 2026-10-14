import { describe, it, expect, vi } from 'vitest';
import { avisar } from '../avisos';

// Captura el último aviso emitido
function capturar(fn) {
  const alLlegar = vi.fn();
  window.addEventListener('app-aviso', alLlegar);
  try { fn(); } finally { window.removeEventListener('app-aviso', alLlegar); }
  return alLlegar.mock.calls.map(([e]) => e.detail);
}

describe('avisar', () => {
  it('emite un evento con el texto', () => {
    expect(capturar(() => avisar('Hola'))).toEqual([{ texto: 'Hola', tipo: 'info' }]);
  });
  it('deduce "error" por el texto', () => {
    expect(capturar(() => avisar('No se pudo guardar'))[0].tipo).toBe('error');
    expect(capturar(() => avisar('Elegí una propiedad'))[0].tipo).toBe('error');
    expect(capturar(() => avisar('Completá los datos'))[0].tipo).toBe('error');
  });
  it('deduce "ok" por el texto', () => {
    expect(capturar(() => avisar('Contrato guardado'))[0].tipo).toBe('ok');
    expect(capturar(() => avisar('Cobro registrado'))[0].tipo).toBe('ok');
  });
  it('respeta el tipo indicado', () => {
    expect(capturar(() => avisar('No se pudo', 'info'))[0].tipo).toBe('info');
    expect(capturar(() => avisar('Hola', 'ok'))[0].tipo).toBe('ok');
  });
  it('saca los emojis del principio pero igual deduce el tipo', () => {
    expect(capturar(() => avisar('⚠️ Revisá las fechas'))[0]).toEqual({ texto: 'Revisá las fechas', tipo: 'error' });
    expect(capturar(() => avisar('✅ Listo'))[0]).toEqual({ texto: 'Listo', tipo: 'ok' });
  });
  it('un texto vacío no emite nada', () => {
    expect(capturar(() => avisar(''))).toEqual([]);
    expect(capturar(() => avisar(null))).toEqual([]);
    expect(capturar(() => avisar('   '))).toEqual([]);
  });
});
