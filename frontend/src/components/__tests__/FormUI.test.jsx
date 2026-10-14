import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Botones, InputG, GridChecks, AccordionH } from '../common/FormUI';
import OpcionesMoneda from '../common/OpcionesMoneda';

describe('InputG', () => {
  it('muestra la etiqueta y el valor', () => {
    render(<InputG label="Nombre" name="nombre" valorActual="Ana" onChange={() => {}} />);
    expect(screen.getByDisplayValue('Ana')).toHaveAttribute('name', 'nombre');
    expect(screen.getByText('Nombre')).toBeInTheDocument();
  });
  it('un campo requerido se marca para lectores de pantalla', () => {
    render(<InputG label="DNI" name="dni" requerido valorActual="" onChange={() => {}} />);
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-required', 'true');
  });
  it('un error se anuncia con role="alert" y marca el campo como inválido', () => {
    render(<InputG label="DNI" name="dni" error="Ingresá el DNI" valorActual="" onChange={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Ingresá el DNI');
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  });
  it('sin error no hay alerta ni aria-invalid', () => {
    render(<InputG label="DNI" name="dni" valorActual="" onChange={() => {}} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
  });
  it('llama a onChange al escribir', async () => {
    const user = userEvent.setup();
    const alCambiar = vi.fn();
    render(<InputG label="Nombre" name="nombre" valorActual="" onChange={alCambiar} />);
    await user.type(screen.getByRole('textbox'), 'ab');
    expect(alCambiar).toHaveBeenCalledTimes(2);
  });
  it('en números con mínimo 0 bloquea -, +, e y E', () => {
    render(<InputG label="Monto" name="monto" type="number" min="0" valorActual="" onChange={() => {}} />);
    const input = screen.getByRole('spinbutton');
    ['-', '+', 'e', 'E'].forEach(key => expect(fireEvent.keyDown(input, { key })).toBe(false)); // false = se canceló la tecla
    expect(fireEvent.keyDown(input, { key: '5' })).toBe(true);
  });
  it('en números que admiten negativos no bloquea nada', () => {
    render(<InputG label="Ajuste" name="ajuste" type="number" valorActual="" onChange={() => {}} />);
    expect(fireEvent.keyDown(screen.getByRole('spinbutton'), { key: '-' })).toBe(true);
  });
  it('con ícono envuelve el input', () => {
    const { container } = render(<InputG label="Buscar" name="q" icon="fa-search" valorActual="" onChange={() => {}} />);
    expect(container.querySelector('.input-with-icon i.fa-search')).toBeInTheDocument();
  });
});

describe('Botones', () => {
  it('marca la opción activa y avisa al elegir otra', async () => {
    const user = userEvent.setup();
    const alCambiar = vi.fn();
    render(<Botones label="Tipo" name="tipo" options={['Física', 'Jurídica']} valorActual="Física" onChange={alCambiar} />);
    expect(screen.getByRole('button', { name: 'Física' })).toHaveClass('btn-rojo');
    expect(screen.getByRole('button', { name: 'Jurídica' })).toHaveClass('btn-outline');
    await user.click(screen.getByRole('button', { name: 'Jurídica' }));
    expect(alCambiar).toHaveBeenCalledWith({ target: { name: 'tipo', value: 'Jurídica', type: 'text' } });
  });
});

describe('GridChecks', () => {
  it('refleja lo marcado y avisa los cambios', async () => {
    const user = userEvent.setup();
    const alMarcar = vi.fn();
    render(<GridChecks title="Servicios" arrayName="servicios" options={['Luz', 'Gas']} valoresActuales={['Luz']} onChangeCheck={alMarcar} />);
    expect(screen.getByLabelText('Luz')).toBeChecked();
    expect(screen.getByLabelText('Gas')).not.toBeChecked();
    await user.click(screen.getByLabelText('Gas'));
    expect(alMarcar).toHaveBeenCalledWith('servicios', 'Gas', true);
    await user.click(screen.getByLabelText('Luz'));
    expect(alMarcar).toHaveBeenLastCalledWith('servicios', 'Luz', false);
  });
});

describe('AccordionH', () => {
  it('es un botón accesible con aria-expanded', () => {
    render(<AccordionH id="datos" title="Datos" icon="fa-user" isOpen={true} onToggle={() => {}} />);
    const cab = screen.getByRole('button', { name: /Datos/ });
    expect(cab).toHaveAttribute('aria-expanded', 'true');
  });
  it('se abre con clic y con teclado (Enter / Espacio)', async () => {
    const user = userEvent.setup();
    const alAlternar = vi.fn();
    render(<AccordionH id="datos" title="Datos" icon="fa-user" isOpen={false} onToggle={alAlternar} />);
    const cab = screen.getByRole('button', { name: /Datos/ });
    expect(cab).toHaveAttribute('aria-expanded', 'false');
    await user.click(cab);
    cab.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(alAlternar).toHaveBeenCalledTimes(3);
    expect(alAlternar).toHaveBeenCalledWith('datos');
  });
});

describe('OpcionesMoneda', () => {
  it('ofrece pesos, dólares y euros', () => {
    render(<select aria-label="moneda"><OpcionesMoneda /></select>);
    expect(screen.getAllByRole('option').map(o => o.value)).toEqual(['ARS', 'USD', 'EUR']);
  });
});
