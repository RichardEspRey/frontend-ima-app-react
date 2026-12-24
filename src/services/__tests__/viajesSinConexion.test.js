import { describe, expect, it, vi } from 'vitest';
import { descargarViajesActivos } from '../viajesSinConexion';
import { vigilarFetch } from '../../utils/conexion';
import { CAUSA, ErrorServidor } from '../../utils/errores';
import { FILTROS_VACIOS } from '../../store/useViajesFiltrosStore';
import { camposDeLista, obtenerViaje } from '../viajes';

const usuario = { id: 7, tipo_usuario: 'user' };
const TODOS = { viajes_tab_en_ruta: true, viajes_tab_despacho: true, viajes_tab_upcoming: true };
const viajesPor = { 2: ['10', '11', '12'], 1: ['20'], 0: [] };

const responder = (archivo, campos) => {
  if (campos.op === 'getPaginated') {
    const ids = viajesPor[campos.tabValue];
    const desde = campos.page * campos.limit;
    return { status: 'success', total: String(ids.length), trips: ids.slice(desde, desde + Number(campos.limit)).map((trip_id) => ({ trip_id })) };
  }
  if (campos.op === 'getById') return { status: 'success', trip: { trip_id: campos.trip_id }, etapas: [] };
  return { status: 'success' };
};

const correr = (extra = {}) => {
  const leer = vi.fn(async (archivo, campos) => responder(archivo, campos));
  const opciones = { usuario, permisos: TODOS, porPagina: 2, signal: new AbortController().signal, leer, ...extra };
  return { leer: opciones.leer, listo: descargarViajesActivos(opciones) };
};
const abiertos = (leer) => leer.mock.calls.filter(([, campos]) => campos.op === 'getById').map(([, campos]) => campos.trip_id);

describe('descargarViajesActivos', () => {
  it('descarga todos los viajes activos, aunque ocupen varias páginas', async () => {
    const { leer, listo } = correr();
    expect(await listo).toBe(4);
    expect(abiertos(leer)).toEqual(['10', '11', '12', '20']);
  });

  it('solo pide las pestañas que la persona puede ver', async () => {
    const { leer, listo } = correr({ permisos: { viajes_tab_despacho: true } });
    await listo;
    expect(abiertos(leer)).toEqual(['20']);
    const nada = correr({ permisos: {} });
    await nada.listo;
    expect(nada.leer).not.toHaveBeenCalled();
  });

  it('sigue con los demás si un viaje falla y se detiene si no hay conexión', async () => {
    const conFallo = (error) => vi.fn(async (archivo, campos) => {
      if (campos.trip_id === '10') throw error;
      return responder(archivo, campos);
    });
    const uno = correr({ leer: conFallo(new Error('roto')) });
    await uno.listo;
    expect(abiertos(uno.leer)).toHaveLength(4);
    const corte = correr({ leer: conFallo(new ErrorServidor(CAUSA.CONEXION, new Error('sin red'))) });
    await expect(corte.listo).rejects.toThrow();
    expect(abiertos(corte.leer)).toEqual(['10']);
  });

  it('no sigue después de cerrar sesión', async () => {
    const control = new AbortController();
    const leer = vi.fn(async (archivo, campos) => { control.abort(); return responder(archivo, campos); });
    await expect(correr({ signal: control.signal, leer }).listo).rejects.toThrow();
    expect(leer).toHaveBeenCalledTimes(1);
  });

  it('un viaje que nadie abrió y su lista se leen durante un corte', async () => {
    const copias = new Map();
    const api = import.meta.env.VITE_API_HOST;
    let hayRed = true;
    const red = async (url, { body }) => {
      if (!hayRed) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(responder(url, Object.fromEntries(body))));
    };
    vi.stubGlobal('fetch', vigilarFetch(red, api, {
      obtenerUsuario: () => 7,
      guardar: (llave, texto) => copias.set(llave, { texto, fecha: Date.now() }),
      leer: async (llave) => copias.get(llave) ?? null,
    }));
    await descargarViajesActivos({ usuario, permisos: TODOS, porPagina: 25, signal: new AbortController().signal });
    hayRed = false;

    expect((await obtenerViaje('12')).trip.trip_id).toBe('12');
    const cuerpo = new FormData();
    Object.entries(camposDeLista({ ...FILTROS_VACIOS, tabValue: 2, page: 0, rowsPerPage: 25 }, usuario)).forEach(([c, v]) => cuerpo.append(c, v));
    expect((await (await fetch(`${api}/new_tripsv2.php`, { method: 'POST', body: cuerpo })).json()).trips).toHaveLength(3);
    await expect(obtenerViaje('99')).rejects.toThrow();
    vi.unstubAllGlobals();
  });
});
