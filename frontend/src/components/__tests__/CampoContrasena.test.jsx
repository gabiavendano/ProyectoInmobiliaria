import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CampoContrasena from '../common/CampoContrasena';

describe('CampoContrasena', () => {
  it('empieza oculta (tipo password) con el botón "Mostrar contraseña"', () => {
    render(<CampoContrasena aria-label="clave" />);
    expect(screen.getByLabelText('clave')).toHaveAttribute('type', 'password');
    const boton = screen.getByRole('button', { name: 'Mostrar contraseña' });
    expect(boton).toHaveAttribute('aria-pressed', 'false');
  });
  it('el ojo alterna entre ver y ocultar', async () => {
    const user = userEvent.setup();
    render(<CampoContrasena aria-label="clave" />);
    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(screen.getByLabelText('clave')).toHaveAttribute('type', 'text');
    const ocultar = screen.getByRole('button', { name: 'Ocultar contraseña' });
    expect(ocultar).toHaveAttribute('aria-pressed', 'true');
    await user.click(ocultar);
    expect(screen.getByLabelText('clave')).toHaveAttribute('type', 'password');
  });
  it('el botón del ojo no envía el formulario', async () => {
    const user = userEvent.setup();
    const alEnviar = vi.fn((e) => e.preventDefault());
    render(<form onSubmit={alEnviar}><CampoContrasena aria-label="clave" /></form>);
    await user.click(screen.getByRole('button'));
    expect(alEnviar).not.toHaveBeenCalled();
  });
  it('pasa las props al input (placeholder, valor, onChange)', async () => {
    const user = userEvent.setup();
    const alCambiar = vi.fn();
    render(<CampoContrasena aria-label="clave" placeholder="Tu clave" onChange={alCambiar} />);
    const input = screen.getByPlaceholderText('Tu clave');
    await user.type(input, 'abc');
    expect(alCambiar).toHaveBeenCalledTimes(3);
  });
  it('no deja que le fuercen type="text" desde afuera', () => {
    render(<CampoContrasena aria-label="clave" type="text" />);
    expect(screen.getByLabelText('clave')).toHaveAttribute('type', 'password');
  });
});
