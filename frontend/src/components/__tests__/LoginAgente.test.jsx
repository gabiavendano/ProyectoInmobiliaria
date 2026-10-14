import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Se reemplaza la capa de red: estos tests no necesitan el backend
vi.mock('../../services/api', () => ({
  login: vi.fn(),
  marcarSesion: vi.fn(),
}));

import LoginAgente from '../publico/LoginAgente';
import { login, marcarSesion } from '../../services/api';

const preparar = () => {
  const onIngreso = vi.fn();
  const onVolver = vi.fn();
  const user = userEvent.setup();
  render(<LoginAgente onIngreso={onIngreso} onVolver={onVolver} />);
  const usuario = screen.getByPlaceholderText('Email / Usuario');
  const clave = screen.getByPlaceholderText('Contraseña');
  const enviar = screen.getByRole('button', { name: /Ingresar al Panel/ });
  return { onIngreso, onVolver, user, usuario, clave, enviar };
};

beforeEach(() => { vi.mocked(login).mockReset(); vi.mocked(marcarSesion).mockReset(); });

describe('LoginAgente', () => {
  it('no llama al servidor si faltan datos', async () => {
    const { user, usuario, enviar } = preparar();
    await user.click(enviar);
    expect(screen.getByRole('alert')).toHaveTextContent('Completá el usuario y la contraseña.');
    await user.type(usuario, 'agente@x.com');
    await user.click(enviar);
    expect(login).not.toHaveBeenCalled();
  });
  it('un usuario con solo espacios cuenta como vacío', async () => {
    const { user, usuario, clave, enviar } = preparar();
    await user.type(usuario, '   ');
    await user.type(clave, 'Clave1234');
    await user.click(enviar);
    expect(login).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
  it('con datos correctos inicia sesión, marca la sesión y avisa a la app', async () => {
    vi.mocked(login).mockResolvedValue({ data: { usuario: { username: 'agente@x.com', rol: 'AGENTE' } } });
    const { onIngreso, user, usuario, clave, enviar } = preparar();
    await user.type(usuario, '  agente@x.com  ');
    await user.type(clave, 'Clave1234');
    await user.click(enviar);
    await waitFor(() => expect(onIngreso).toHaveBeenCalledWith({ username: 'agente@x.com', rol: 'AGENTE' }));
    expect(login).toHaveBeenCalledWith({ username: 'agente@x.com', password: 'Clave1234' });   // el usuario va sin espacios
    expect(marcarSesion).toHaveBeenCalledTimes(1);
  });
  it('muestra el mensaje del servidor si las credenciales son incorrectas', async () => {
    vi.mocked(login).mockRejectedValue({ response: { status: 401, data: { error: 'Usuario o contraseña incorrectos' } } });
    const { onIngreso, user, usuario, clave, enviar } = preparar();
    await user.type(usuario, 'agente@x.com');
    await user.type(clave, 'mala');
    await user.click(enviar);
    expect(await screen.findByRole('alert')).toHaveTextContent('Usuario o contraseña incorrectos');
    expect(onIngreso).not.toHaveBeenCalled();
    expect(marcarSesion).not.toHaveBeenCalled();
  });
  it('si el servidor no manda mensaje, muestra uno genérico', async () => {
    vi.mocked(login).mockRejectedValue({ response: { status: 500, data: {} } });
    const { user, usuario, clave, enviar } = preparar();
    await user.type(usuario, 'a@x.com'); await user.type(clave, 'Clave1234');
    await user.click(enviar);
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo ingresar. Probá de nuevo.');
  });
  it('si no hay conexión lo dice', async () => {
    vi.mocked(login).mockRejectedValue(new Error('Network Error'));
    const { user, usuario, clave, enviar } = preparar();
    await user.type(usuario, 'a@x.com'); await user.type(clave, 'Clave1234');
    await user.click(enviar);
    expect(await screen.findByRole('alert')).toHaveTextContent('No hay conexión con el servidor.');
  });
  it('mientras ingresa, el botón se deshabilita (evita doble envío)', async () => {
    let resolver;
    vi.mocked(login).mockReturnValue(new Promise((r) => { resolver = r; }));
    const { onIngreso, user, usuario, clave, enviar } = preparar();
    await user.type(usuario, 'a@x.com'); await user.type(clave, 'Clave1234');
    await user.click(enviar);
    expect(await screen.findByRole('button', { name: 'Ingresando...' })).toBeDisabled();
    resolver({ data: { usuario: { username: 'a@x.com' } } });
    await waitFor(() => expect(onIngreso).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: /Ingresar al Panel/ })).toBeEnabled();
  });
  it('la contraseña se escribe oculta y se puede mostrar con el ojo', async () => {
    const { user, clave } = preparar();
    expect(clave).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(clave).toHaveAttribute('type', 'text');
  });
  it('"Volver al Mapa Público" llama a onVolver', async () => {
    const { onVolver, user } = preparar();
    await user.click(screen.getByRole('button', { name: /Volver al Mapa Público/ }));
    expect(onVolver).toHaveBeenCalledTimes(1);
  });
});
