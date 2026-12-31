import { afterEach, describe, expect, it, vi } from 'vitest';
import { estadoConexion, olvidarCopiasVistas, vigilarFetch } from '../conexion';
import { llaveDeCopia, valeComoCopia } from '../copias';

const API = 'https://ejemplo.test/API';
const form = (campos) => { const fd = new FormData(); Object.entries(campos).forEach(([k, v]) => fd.append(k, v)); return fd; };
const caida = () => Promise.reject(new TypeError('Failed to fetch'));

describe('llaveDeCopia', () => {
  it('solo acepta lecturas conocidas', () => {
    expect(llaveDeCopia(`${API}/new_trips.php`, form({ op: 'getById', trip_id: '1' }), 14)).toBeTruthy();
    expect(llaveDeCopia(`${API}/new_trips.php`, form({ op: 'Update', trip_id: '1' }), 14)).toBeNull();
    expect(llaveDeCopia(`${API}/Notifications.php`, 'op=getNew', 14)).toBeNull();
    expect(llaveDeCopia(`${API}/new_tripsv2.php`, 'op=get_next_trip_number', 14)).toBeNull();
    expect(llaveDeCopia(`${API}/features.php`, 'op=get_users', 14)).toBeNull();
    expect(llaveDeCopia(`${API}/pagos_admin.php`, 'op=get_weeks', 14)).toBeNull();
    expect(llaveDeCopia(`${API}/Auth.php`, 'op=new_login', 14)).toBeNull();
  });

  it('distingue personas y parámetros, no el orden ni la versión de la app', () => {
    const llave = (cuerpo, usuario = 14) => llaveDeCopia(`${API}/new_trips.php`, cuerpo, usuario);
    expect(llave('op=getById&trip_id=1')).toBe(llave(form({ trip_id: '1', op: 'getById', _app: 'x' })));
    expect(llave('op=getById&trip_id=1')).not.toBe(llave('op=getById&trip_id=2'));
    expect(llave('op=getById&trip_id=1')).not.toBe(llave('op=getById&trip_id=1', 15));
  });
});

describe('valeComoCopia', () => {
  it('descarta errores y lo que no es JSON', () => {
    expect(valeComoCopia('{"status":"success"}')).toBe(true);
    expect(valeComoCopia('{"status":"error"}')).toBe(false);
    expect(valeComoCopia('<b>Warning</b>')).toBe(false);
  });
});

describe('ver sin conexión', () => {
  afterEach(() => { olvidarCopiasVistas(); vi.useRealTimers(); });
  const leer = vi.fn(async () => ({ texto: '{"status":"success","trip":1}', fecha: 1000 }));
  const opciones = { method: 'POST', body: 'op=getById&trip_id=1' };

  it('guarda lo que se lee con conexión', async () => {
    const guardar = vi.fn();
    const pedir = vigilarFetch(async () => new Response('{"a":1}'), API, { guardar, leer });
    expect(await (await pedir(`${API}/new_trips.php`, opciones)).json()).toEqual({ a: 1 });
    expect(guardar).toHaveBeenCalledWith(expect.any(String), '{"a":1}');
  });

  it('sin red contesta la copia y dice de cuándo es', async () => {
    const pedir = vigilarFetch(caida, API, { leer });
    expect(await (await pedir(`${API}/new_trips.php`, opciones)).json()).toEqual({ status: 'success', trip: 1 });
    expect(estadoConexion()).toMatchObject({ copiaDesde: 1000, volvio: false });
    await vigilarFetch(async () => new Response('{}'), API)(`${API}/otro.php`);
    expect(estadoConexion()).toMatchObject({ copiaDesde: 1000, volvio: true, caida: false });
  });

  it('un guardado o una lectura que exige lo más reciente nunca salen de una copia', async () => {
    const pedir = vigilarFetch(caida, API, { leer });
    await expect(pedir(`${API}/new_trips.php`, { body: 'op=Update&trip_id=1' })).rejects.toThrow(/conectar/);
    await expect(pedir(`${API}/new_trips.php`, { ...opciones, sinCopia: true })).rejects.toThrow(/conectar/);
  });

  it('si la red se queda colgada usa la copia en vez de esperar', async () => {
    vi.useFakeTimers();
    const pedir = vigilarFetch(() => new Promise(() => {}), API, { leer });
    const pendiente = pedir(`${API}/new_trips.php`, opciones);
    await vi.advanceTimersByTimeAsync(12000);
    expect((await pendiente).ok).toBe(true);
  });
});
