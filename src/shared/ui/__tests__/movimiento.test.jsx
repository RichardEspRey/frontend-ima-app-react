import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ListaViva } from '../ListaViva';
import { palomear } from '../animar';
import { Button, Dialog } from '../piezas';
import { useLlaves } from '../useLlaves';

const conAnimaciones = () => {
  Element.prototype.animate = vi.fn(() => ({}));
  window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
};

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  delete Element.prototype.animate;
  window.matchMedia = originalMatchMedia;
  vi.useRealTimers();
});

describe('useLlaves', () => {
  it('conserva la llave de los renglones que se quedan', () => {
    const { result, rerender } = renderHook(({ n }) => useLlaves(n), { initialProps: { n: 3 } });
    const tercera = result.current.llave(2);
    result.current.quitar(1);
    rerender({ n: 2 });
    expect(result.current.llave(1)).toBe(tercera);
    rerender({ n: 3 });
    expect(new Set([0, 1, 2].map(result.current.llave)).size).toBe(3);
  });
});

describe('botón que carga', () => {
  it('guarda su texto en su lugar, se bloquea y anuncia que terminó', async () => {
    conAnimaciones();
    vi.useFakeTimers();
    render(<Button loading textoCargando="Subiendo…">Subir</Button>);
    const boton = screen.getByRole('button');
    expect(boton.disabled).toBe(true);
    expect(boton.getAttribute('aria-busy')).toBe('true');
    expect(boton.textContent).toContain('Subir');
    expect(screen.getByText('Subiendo…')).toBeTruthy();
    let termino = false;
    act(() => { palomear().then(() => { termino = true; }); });
    expect(screen.getByText('Listo')).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(600));
    expect(termino).toBe(true);
  });

  it('no hace esperar si no hay animaciones', async () => {
    render(<Button loading>Guardar</Button>);
    await palomear();
    expect(screen.queryByText('Listo')).toBeNull();
  });
});

describe('ventana que se cierra', () => {
  it('se despide sin estorbar y luego se quita', async () => {
    conAnimaciones();
    vi.useFakeTimers();
    const { rerender } = render(<Dialog open>Hola</Dialog>);
    rerender(<Dialog open={false}>Hola</Dialog>);
    await act(async () => {});
    const resto = document.querySelector('.saliendo');
    expect(resto.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('dialog')).toBeNull();
    vi.advanceTimersByTime(200);
    expect(document.querySelector('.saliendo')).toBeNull();
  });

  it('desaparece en el momento si no hay animaciones', async () => {
    const { rerender } = render(<Dialog open>Hola</Dialog>);
    rerender(<Dialog open={false}>Hola</Dialog>);
    await act(async () => {});
    expect(screen.queryByText('Hola')).toBeNull();
  });
});

const Lista = () => {
  const [filas, setFilas] = useState(['a', 'b', 'c']);
  return (
    <>
      <button onClick={() => setFilas(['a', 'c'])}>una</button>
      <button onClick={() => setFilas([])}>todas</button>
      <div data-testid="lista"><ListaViva>{filas.map((f) => <p key={f}>{f}</p>)}</ListaViva></div>
    </>
  );
};

describe('ListaViva', () => {
  it('pliega el renglón quitado en su lugar y luego lo retira', async () => {
    conAnimaciones();
    vi.useFakeTimers();
    render(<Lista />);
    fireEvent.click(screen.getByText('una'));
    await act(async () => {});
    expect(screen.getByTestId('lista').textContent).toBe('abc');
    vi.advanceTimersByTime(250);
    expect(screen.getByTestId('lista').textContent).toBe('ac');
  });

  it('al vaciarse de golpe no deja restos', async () => {
    conAnimaciones();
    render(<Lista />);
    fireEvent.click(screen.getByText('todas'));
    await act(async () => {});
    expect(screen.getByTestId('lista').textContent).toBe('');
  });
});
