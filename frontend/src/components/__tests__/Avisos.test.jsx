import { describe, it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Avisos from '../common/Avisos';
import { avisar } from '../../utils/avisos';

describe('<Avisos />', () => {
  it('no muestra nada al principio', () => {
    const { container } = render(<Avisos />);
    expect(container).toBeEmptyDOMElement();
  });
  it('muestra un error con role="alert"', () => {
    render(<Avisos />);
    act(() => avisar('No se pudo guardar el contrato'));
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar el contrato');
  });
  it('muestra un aviso informativo o de éxito con role="status"', () => {
    render(<Avisos />);
    act(() => avisar('Contrato guardado'));
    expect(screen.getByRole('status')).toHaveTextContent('Contrato guardado');
  });
  it('se puede cerrar con la ×', async () => {
    const user = userEvent.setup();
    render(<Avisos />);
    act(() => avisar('Hola', 'info'));
    await user.click(screen.getByRole('button', { name: 'Cerrar aviso' }));
    expect(screen.queryByText('Hola')).not.toBeInTheDocument();
  });
  it('conserva como máximo 4 avisos a la vez', () => {
    render(<Avisos />);
    act(() => { for (let i = 1; i <= 7; i++) avisar(`Mensaje ${i}`, 'info'); });
    expect(screen.getAllByRole('status')).toHaveLength(4);
    expect(screen.getByText('Mensaje 7')).toBeInTheDocument();
    expect(screen.queryByText('Mensaje 1')).not.toBeInTheDocument();
  });
  it('al desmontar deja de escuchar (no hay fugas)', () => {
    const { unmount } = render(<Avisos />);
    unmount();
    expect(() => act(() => avisar('Después'))).not.toThrow();
  });
});
