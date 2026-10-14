import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CalendarioDisponibilidad from '../common/CalendarioDisponibilidad';

// "Hoy" fijo: 5 de octubre de 2026 (se muestran octubre y noviembre)
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 9, 5, 12, 0, 0) }); });
afterEach(() => { vi.useRealTimers(); });

const dia = (dd, mm = 10) => `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/2026`;
const celda = (dd, estado, mm = 10) => screen.getByLabelText(`${dia(dd, mm)}: ${estado}`);

describe('CalendarioDisponibilidad: lectura', () => {
  it('muestra el mes actual y el siguiente', () => {
    render(<CalendarioDisponibilidad />);
    expect(screen.getByText('Octubre 2026')).toBeInTheDocument();
    expect(screen.getByText('Noviembre 2026')).toBeInTheDocument();
  });
  it('sin estadías dice que todo está libre', () => {
    render(<CalendarioDisponibilidad />);
    expect(screen.getByText(/Sin estadías cargadas/)).toBeInTheDocument();
  });
  it('cuenta las estadías en singular y plural', () => {
    const { rerender } = render(<CalendarioDisponibilidad ocupadas={[{ desde: '2026-10-10', hasta: '2026-10-13' }]} />);
    expect(screen.getByText('1 estadía próxima')).toBeInTheDocument();
    rerender(<CalendarioDisponibilidad ocupadas={[{ desde: '2026-10-10', hasta: '2026-10-13' }, { desde: '2026-10-20', hasta: '2026-10-22' }]} />);
    expect(screen.getByText('2 estadías próximas')).toBeInTheDocument();
  });
  it('marca ocupadas las noches de llegada hasta la víspera de la salida', () => {
    render(<CalendarioDisponibilidad ocupadas={[{ desde: '2026-10-10', hasta: '2026-10-13' }]} />);
    celda(10, 'Ocupado'); celda(11, 'Ocupado'); celda(12, 'Ocupado');
    celda(13, 'Libre');       // el día de salida queda libre
    celda(9, 'Libre');
  });
  it('un borrador se muestra como "Reservado (sin confirmar)" y aparece en la leyenda', () => {
    render(<CalendarioDisponibilidad ocupadas={[{ desde: '2026-10-10', hasta: '2026-10-12', estado: 'Borrador' }]} />);
    celda(10, 'Reservado (sin confirmar)');
    expect(screen.getByText('Sin confirmar')).toBeInTheDocument();
  });
  it('los días pasados se muestran deshabilitados', () => {
    render(<CalendarioDisponibilidad onSeleccion={() => {}} />);
    const ayer = celda(4, 'Fecha pasada');
    expect(ayer).toBeDisabled();
    expect(celda(5, 'Libre')).toBeEnabled();     // hoy se puede elegir
  });
  it('sin onSeleccion es solo de consulta: ningún día se puede tocar', () => {
    render(<CalendarioDisponibilidad />);
    expect(celda(20, 'Libre')).toBeDisabled();
    expect(screen.queryByText('Tu selección')).not.toBeInTheDocument();
  });
  it('navega entre meses y no deja ir al pasado', async () => {
    const user = userEvent.setup({ advanceTimers: () => {} });
    render(<CalendarioDisponibilidad />);
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    expect(screen.getByText('Noviembre 2026')).toBeInTheDocument();
    expect(screen.getByText('Diciembre 2026')).toBeInTheDocument();
    expect(screen.queryByText('Octubre 2026')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Mes anterior' }));
    expect(screen.getByText('Octubre 2026')).toBeInTheDocument();
  });
});

describe('CalendarioDisponibilidad: elegir fechas', () => {
  const abrir = (props = {}) => {
    const onSeleccion = vi.fn();
    const user = userEvent.setup({ advanceTimers: () => {} });
    const view = render(<CalendarioDisponibilidad onSeleccion={onSeleccion} {...props} />);
    return { onSeleccion, user, ...view };
  };

  it('el primer clic elige la llegada', async () => {
    const { onSeleccion, user } = abrir();
    await user.click(celda(20, 'Libre'));
    expect(onSeleccion).toHaveBeenCalledWith({ desde: '2026-10-20', hasta: '' });
  });
  it('el segundo clic elige la salida', async () => {
    const { onSeleccion, user } = abrir({ seleccion: { desde: '2026-10-20', hasta: '' } });
    await user.click(celda(23, 'Libre'));
    expect(onSeleccion).toHaveBeenCalledWith({ desde: '2026-10-20', hasta: '2026-10-23' });
  });
  it('una fecha anterior a la llegada pasa a ser la nueva llegada', async () => {
    const { onSeleccion, user } = abrir({ seleccion: { desde: '2026-10-20', hasta: '' } });
    await user.click(celda(15, 'Libre'));
    expect(onSeleccion).toHaveBeenCalledWith({ desde: '2026-10-15', hasta: '' });
  });
  it('con una estadía ya completa, un clic empieza una nueva', async () => {
    const { onSeleccion, user } = abrir({ seleccion: { desde: '2026-10-20', hasta: '2026-10-23' } });
    await user.click(celda(28, 'Libre'));
    expect(onSeleccion).toHaveBeenCalledWith({ desde: '2026-10-28', hasta: '' });
  });
  it('no deja elegir como llegada una noche ocupada', async () => {
    const { onSeleccion, user } = abrir({ ocupadas: [{ desde: '2026-10-10', hasta: '2026-10-13' }] });
    await user.click(celda(11, 'Ocupado'));
    expect(onSeleccion).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('ya está ocupada');
  });
  it('el día de salida de otra estadía SÍ sirve como llegada', async () => {
    const { onSeleccion, user } = abrir({ ocupadas: [{ desde: '2026-10-10', hasta: '2026-10-13' }] });
    await user.click(celda(13, 'Libre'));
    expect(onSeleccion).toHaveBeenCalledWith({ desde: '2026-10-13', hasta: '' });
  });
  it('si el rango pisa noches ocupadas, toma la fecha tocada como nueva llegada y avisa', async () => {
    const { onSeleccion, user } = abrir({
      ocupadas: [{ desde: '2026-10-22', hasta: '2026-10-24' }],
      seleccion: { desde: '2026-10-20', hasta: '' },
    });
    await user.click(celda(26, 'Libre'));
    expect(onSeleccion).toHaveBeenCalledWith({ desde: '2026-10-26', hasta: '' });
    expect(screen.getByRole('alert')).toHaveTextContent('noches ocupadas');
  });
  it('un borrador no impide elegir esas fechas', async () => {
    const { onSeleccion, user } = abrir({ ocupadas: [{ desde: '2026-10-10', hasta: '2026-10-13', estado: 'Borrador' }] });
    await user.click(celda(11, 'Reservado (sin confirmar)'));
    expect(onSeleccion).toHaveBeenCalledWith({ desde: '2026-10-11', hasta: '' });
  });
  it('muestra el resumen con las noches (singular y plural)', () => {
    const { rerender } = abrir({ seleccion: { desde: '2026-10-20', hasta: '2026-10-23' } });
    expect(screen.getByText(/3 noches/)).toBeInTheDocument();
    rerender(<CalendarioDisponibilidad onSeleccion={() => {}} seleccion={{ desde: '2026-10-20', hasta: '2026-10-21' }} />);
    expect(screen.getByText(/1 noche$/)).toBeInTheDocument();
  });
  it('con solo la llegada pide elegir la salida', () => {
    abrir({ seleccion: { desde: '2026-10-20', hasta: '' } });
    expect(screen.getByText(/Ahora elegí el día de salida/)).toBeInTheDocument();
  });
  it('"Borrar" limpia la selección', async () => {
    const { onSeleccion, user } = abrir({ seleccion: { desde: '2026-10-20', hasta: '2026-10-23' } });
    await user.click(screen.getByRole('button', { name: 'Borrar' }));
    expect(onSeleccion).toHaveBeenCalledWith({ desde: '', hasta: '' });
  });
});
