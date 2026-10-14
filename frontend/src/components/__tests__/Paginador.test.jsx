import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Paginador from '../common/Paginador';

const props = { pagina: 1, totalPaginas: 4, total: 80, desde: 26, hasta: 50 };

describe('Paginador', () => {
  it('no se muestra si hay una sola página', () => {
    const { container } = render(<Paginador {...props} totalPaginas={1} onCambiar={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
  it('muestra el rango y marca la página actual', () => {
    render(<Paginador {...props} onCambiar={() => {}} etiqueta="cobros" />);
    expect(screen.getByText('Mostrando 26–50 de 80 cobros')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
  });
  it('avisa a qué página ir', async () => {
    const onCambiar = vi.fn();
    render(<Paginador {...props} onCambiar={onCambiar} />);
    await userEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
    await userEvent.click(screen.getByRole('button', { name: '1' }));
    expect(onCambiar).toHaveBeenNthCalledWith(1, 2);
    expect(onCambiar).toHaveBeenNthCalledWith(2, 0);
  });
  it('deshabilita anterior en la primera y siguiente en la última', () => {
    const { rerender } = render(<Paginador {...props} pagina={0} onCambiar={() => {}} />);
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    rerender(<Paginador {...props} pagina={3} onCambiar={() => {}} />);
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled();
  });
});
