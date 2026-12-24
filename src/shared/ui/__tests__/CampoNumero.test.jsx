import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { CampoNumero } from '../CampoNumero';

const Prueba = ({ alCambiar }) => {
  const [valor, setValor] = useState('');
  return <CampoNumero etiqueta="Precio" decimales={2} value={valor} onChange={(v) => { setValor(v); alCambiar(v); }} />;
};

describe('CampoNumero', () => {
  it('entrega el número limpio y lo ordena al salir', () => {
    const alCambiar = vi.fn();
    render(<Prueba alCambiar={alCambiar} />);
    const campo = screen.getByLabelText('Precio');
    fireEvent.focus(campo);
    fireEvent.change(campo, { target: { value: '$1,250.5' } });
    expect(campo.value).toBe('$1,250.5');
    expect(alCambiar).toHaveBeenLastCalledWith('1250.5');
    fireEvent.blur(campo);
    expect(campo.value).toBe('1,250.50');
  });

  it('avisa al salir, no mientras se escribe', () => {
    render(<Prueba alCambiar={() => {}} />);
    const campo = screen.getByLabelText('Precio');
    fireEvent.focus(campo);
    fireEvent.change(campo, { target: { value: '1250,50' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.blur(campo);
    expect(screen.getByRole('alert').textContent).toMatch(/coma/);
    expect(campo.value).toBe('1250,50');
  });

  it('al entrar conserva la selección y no esconde el error', async () => {
    render(<CampoNumero etiqueta="Total" decimales={2} value="412.3" error="Revisa el total." onChange={() => {}} />);
    const campo = screen.getByLabelText('Total');
    campo.select();
    await act(async () => { campo.focus(); });
    expect(campo.value).toBe('412.3');
    expect(campo.selectionEnd - campo.selectionStart).toBe(5);
    expect(screen.getByRole('alert').textContent).toBe('Revisa el total.');
  });
});
