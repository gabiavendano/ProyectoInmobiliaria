import { describe, it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useModoOscuro } from '../../utils/useModoOscuro';
import { cambiarOscuro, guardarAccesibilidad, OPCIONES_INICIALES } from '../../utils/accesibilidad';

// Mini pantalla que se comporta como el botón luna/sol del mapa público
function Boton() {
  const [oscuro, cambiar] = useModoOscuro();
  return <button onClick={() => cambiar(!oscuro)}>{oscuro ? 'sol' : 'luna'}</button>;
}

describe('useModoOscuro', () => {
  it('arranca con lo guardado', () => {
    guardarAccesibilidad({ ...OPCIONES_INICIALES, oscuro: true });
    render(<Boton />);
    expect(screen.getByRole('button')).toHaveTextContent('sol');
  });
  it('el botón alterna claro/oscuro y lo guarda', async () => {
    const user = userEvent.setup();
    render(<Boton />);
    expect(screen.getByRole('button')).toHaveTextContent('luna');
    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('sol');
    expect(document.documentElement.classList.contains('a11y-oscuro')).toBe(true);
    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('luna');
    expect(document.documentElement.classList.contains('a11y-oscuro')).toBe(false);
  });
  it('dos pantallas que usan el hook quedan siempre sincronizadas (no hay dos modos distintos)', () => {
    render(<><Boton /><Boton /></>);
    const [a, b] = screen.getAllByRole('button');
    act(() => { cambiarOscuro(true); });
    expect(a).toHaveTextContent('sol');
    expect(b).toHaveTextContent('sol');
    act(() => { cambiarOscuro(false); });
    expect(a).toHaveTextContent('luna');
    expect(b).toHaveTextContent('luna');
  });
  it('al desmontar deja de escuchar', () => {
    const { unmount } = render(<Boton />);
    unmount();
    expect(() => act(() => { cambiarOscuro(true); })).not.toThrow();
  });
});
