import { describe, expect, it, vi } from 'vitest';
import { comprobarGuardado } from '../comprobarGuardado';
import { crearCandado } from '../candado';
import { fechaISOLocal } from '../fechas';

const respuesta = (cuerpo, status = 200) =>
  new Response(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), { status });

describe('comprobarGuardado', () => {
  it('devuelve los datos cuando el servidor acepta', async () => {
    await expect(comprobarGuardado(respuesta({ status: 'success', id: 4 }))).resolves.toEqual({ status: 'success', id: 4 });
  });

  it('acepta una respuesta con avisos de PHP antes del JSON', async () => {
    await expect(comprobarGuardado(respuesta('Warning: algo\n{"status":"success"}'))).resolves.toEqual({ status: 'success' });
  });

  it('falla con el mensaje del servidor aunque conteste 200', async () => {
    await expect(comprobarGuardado(respuesta({ status: 'error', message: 'Semana cerrada' }))).rejects.toThrow('Semana cerrada');
    await expect(comprobarGuardado(respuesta({ success: false }))).rejects.toThrow('no se pudo completar');
  });

  it('falla con un error 500 vacío y con una respuesta ilegible', async () => {
    await expect(comprobarGuardado(respuesta('', 500))).rejects.toThrow('500');
    await expect(comprobarGuardado(respuesta('<b>Fatal error</b>'))).rejects.toThrow('no se entiende');
  });
});

describe('crearCandado', () => {
  it('ignora un segundo guardado mientras el primero sigue en curso', async () => {
    let terminar;
    const tarea = vi.fn(() => new Promise((resolver) => { terminar = resolver; }));
    const cambios = [];
    const conCandado = crearCandado((valor) => cambios.push(valor));

    const primero = conCandado(tarea);
    await conCandado(tarea);
    expect(tarea).toHaveBeenCalledTimes(1);

    terminar();
    await primero;
    expect(cambios).toEqual([true, false]);
  });

  it('se libera si el guardado falla', async () => {
    const conCandado = crearCandado();
    await expect(conCandado(async () => { throw new Error('sin red'); })).rejects.toThrow('sin red');
    await expect(conCandado(async () => 'ok')).resolves.toBe('ok');
  });
});

describe('fechaISOLocal', () => {
  it('conserva el día aunque sea de noche', () => {
    expect(fechaISOLocal(new Date(2026, 11, 21, 18, 30))).toBe('2026-12-21');
    expect(fechaISOLocal(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });

  it('devuelve vacío si no hay una fecha válida', () => {
    expect(fechaISOLocal(null)).toBe('');
    expect(fechaISOLocal(new Date('x'))).toBe('');
  });
});
