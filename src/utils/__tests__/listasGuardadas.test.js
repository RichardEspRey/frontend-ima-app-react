import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RECIENTE_MS, VIGENCIA_LISTA_MS, consultarLista, empezarConsulta, esReciente, listaRecordada, marcarListasViejas,
  olvidarListas, puedeCambiarDatos, recordarLista,
} from '../listasGuardadas';
import { vigilarFetch } from '../conexion';

const API = 'https://servidor/API';
const cuerpo = (op) => {
  const fd = new FormData();
  fd.append('op', op);
  return fd;
};

beforeEach(() => olvidarListas());

describe('memoria de listas', () => {
  it('muestra lo recordado y solo lo da por reciente medio minuto', () => {
    recordarLista('viajes', [1], empezarConsulta(), 1000);
    expect(esReciente('viajes', 1000 + RECIENTE_MS - 1)).toBe(true);
    expect(esReciente('viajes', 1000 + RECIENTE_MS)).toBe(false);
    expect(listaRecordada('viajes', 1000 + RECIENTE_MS)).toEqual([1]);
    expect(listaRecordada('viajes', 1001 + VIGENCIA_LISTA_MS)).toBeUndefined();
  });

  it('después de un cambio la lista sigue a la vista pero se vuelve a pedir', () => {
    recordarLista('gastos', [1], empezarConsulta());
    marcarListasViejas();
    expect(esReciente('gastos')).toBe(false);
    expect(listaRecordada('gastos')).toEqual([1]);
  });

  it('una consulta que empezó antes de un guardado no cuenta como reciente', () => {
    const consulta = empezarConsulta();
    marcarListasViejas();
    recordarLista('gastos', ['anterior'], consulta);
    expect(esReciente('gastos')).toBe(false);
  });

  it('lo que llega después de cerrar sesión no se guarda', () => {
    const consulta = empezarConsulta();
    olvidarListas();
    recordarLista('gastos', ['de otra persona'], consulta);
    expect(listaRecordada('gastos')).toBeUndefined();
  });

  it('dos partes que piden lo mismo comparten la petición, salvo que haya un cambio en medio', async () => {
    const pedir = vi.fn(async () => ['a']);
    const primera = consultarLista('tipos', pedir);
    expect(consultarLista('tipos', pedir)).toBe(primera);
    marcarListasViejas();
    await Promise.all([primera, consultarLista('tipos', pedir)]);
    expect(pedir).toHaveBeenCalledTimes(2);
    expect(esReciente('tipos')).toBe(true);
  });

  it('si falla, se puede volver a pedir', async () => {
    await expect(consultarLista('tipos', async () => { throw new Error('x'); })).rejects.toThrow('x');
    await expect(consultarLista('tipos', async () => ['b'])).resolves.toEqual(['b']);
  });

  it('no crece sin límite', () => {
    for (let i = 0; i < 60; i += 1) recordarLista(`l${i}`, i, empezarConsulta());
    expect(listaRecordada('l0')).toBeUndefined();
    expect(listaRecordada('l59')).toBe(59);
  });
});

describe('qué peticiones cambian datos', () => {
  it.each([
    ['new_trips.php', 'getById'], ['new_tripsv2.php', 'getPaginated'], ['Programacion_viajes.php', 'dashboard'],
    ['solicitudes_gastos.php', 'pendientes_ids'], ['Notifications.php', 'getNew'], ['trips.php', 'residuo_trip'],
  ])('%s %s solo lee', (archivo, op) => expect(puedeCambiarDatos(`${API}/${archivo}`, cuerpo(op))).toBe(false));

  it.each([
    ['new_trips.php', 'Update'], ['new_trips.php', 'delete_trip'], ['new_tripsv2.php', 'salida_trip'],
    ['save_expense.php', 'updateExpense'], ['save_expense.php', 'deleteExpense'], ['mtto.php', 'ligarGasto'],
    ['formularios.php', 'edit_gasto'], ['archivo_nuevo.php', 'algo_desconocido'],
  ])('%s %s cambia', (archivo, op) => expect(puedeCambiarDatos(`${API}/${archivo}`, cuerpo(op))).toBe(true));

  it('entiende los demás formatos de cuerpo', () => {
    expect(puedeCambiarDatos(`${API}/x.php`, 'op=getAll')).toBe(false);
    expect(puedeCambiarDatos(`${API}/x.php`, 'op=save')).toBe(true);
    expect(puedeCambiarDatos(`${API}/x.php`, JSON.stringify({ op: 'getAll' }))).toBe(false);
    expect(puedeCambiarDatos(`${API}/x.php`, JSON.stringify({ nombre: 'a' }))).toBe(true);
    expect(puedeCambiarDatos(`${API}/x.php`)).toBe(false);
  });
});

describe('vigilancia de peticiones', () => {
  const responder = () => vi.fn(async () => new Response('{"status":"success"}'));
  const vigilar = (original, extra) => vigilarFetch(original, API, { guardar: vi.fn(), leer: async () => null, ...extra });
  const enviar = (vigilado, archivo, op) => vigilado(`${API}/${archivo}`, { method: 'POST', body: cuerpo(op) });

  it('leer no envejece las listas y guardar sí', async () => {
    const vigilado = vigilar(responder());
    recordarLista('viajes', [1], empezarConsulta());
    await enviar(vigilado, 'new_trips.php', 'getById');
    expect(esReciente('viajes')).toBe(true);
    await enviar(vigilado, 'new_trips.php', 'Update');
    expect(esReciente('viajes')).toBe(false);
  });

  it('un guardado que se corta también las envejece, porque pudo haber quedado', async () => {
    const vigilado = vigilar(vi.fn(async () => { throw new TypeError('sin red'); }));
    recordarLista('viajes', [1], empezarConsulta());
    await expect(enviar(vigilado, 'new_trips.php', 'Update')).rejects.toThrow();
    expect(esReciente('viajes')).toBe(false);
  });

  it('una copia sin conexión no cuenta como reciente', async () => {
    const vigilado = vigilar(vi.fn(async () => { throw new TypeError('sin red'); }), {
      leer: async () => ({ texto: '{"status":"success","trips":[]}', fecha: Date.now() }),
    });
    const consulta = empezarConsulta();
    await enviar(vigilado, 'new_tripsv2.php', 'getPaginated');
    recordarLista('viajes', [], consulta);
    expect(esReciente('viajes')).toBe(false);
  });
});
