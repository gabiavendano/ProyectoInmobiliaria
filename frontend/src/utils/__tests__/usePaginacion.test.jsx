import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePaginacion } from '../usePaginacion';

const lista = Array.from({ length: 60 }, (_, i) => i + 1);

describe('usePaginacion', () => {
  it('empieza en la primera página', () => {
    const { result } = renderHook(() => usePaginacion(lista, 'a'));
    expect(result.current.pagina).toBe(0);
    expect(result.current.items).toHaveLength(25);
  });
  it('cambia de página', () => {
    const { result } = renderHook(() => usePaginacion(lista, 'a'));
    act(() => result.current.setPagina(2));
    expect(result.current.pagina).toBe(2);
    expect(result.current.items).toHaveLength(10);
  });
  it('vuelve a la primera cuando cambian los filtros', () => {
    const { result, rerender } = renderHook(({ k }) => usePaginacion(lista, k), { initialProps: { k: 'a' } });
    act(() => result.current.setPagina(2));
    rerender({ k: 'b' });
    expect(result.current.pagina).toBe(0);
  });
  it('se queda en la página si solo cambian los datos', () => {
    const { result, rerender } = renderHook(({ l }) => usePaginacion(l, 'a'), { initialProps: { l: lista } });
    act(() => result.current.setPagina(1));
    rerender({ l: lista.slice(0, 55) });
    expect(result.current.pagina).toBe(1);
  });
  it('si la página desaparece muestra la última existente', () => {
    const { result, rerender } = renderHook(({ l }) => usePaginacion(l, 'a'), { initialProps: { l: lista } });
    act(() => result.current.setPagina(2));
    rerender({ l: lista.slice(0, 30) });
    expect(result.current.pagina).toBe(1);
  });
});
