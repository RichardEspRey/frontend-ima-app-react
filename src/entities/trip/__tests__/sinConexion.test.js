import { describe, expect, it, vi } from 'vitest';
import { ApiError, CAUSA_ERROR } from '../../../shared/api';
import { vigilarFetch } from '../../../shared/api/conexion';
import { API_BASE } from '../../../shared/config/env';
import { obtenerViajePorId } from '../api/edicion';
import { descargarViajesActivos } from '../api/sinConexion';
import { obtenerViajes } from '../api/viajes';
import { FILTROS_VACIOS } from '../model/useViajesFiltrosStore';

const usuario = { id: 7, tipo_usuario: 'user' };
const TODOS = { viajes_tab_en_ruta: true, viajes_tab_despacho: true, viajes_tab_upcoming: true };
const viajesPor = { 2: ['10', '11', '12'], 1: ['20'], 0: [] };

const responder = (archivo, op, campos) => {
  if (op === 'getPaginated') {
    const ids = viajesPor[campos.tabValue];
    const desde = campos.page * campos.limit;
    return { status: 'success', total: String(ids.length), trips: ids.slice(desde, desde + Number(campos.limit)).map((trip_id) => ({ trip_id })) };
  }
  if (op === 'getById') return { status: 'success', trip: { trip_id: campos.trip_id }, etapas: [] };
  return { status: 'success' };
};

const correr = (extra = {}) => {
  const leer = vi.fn(async (archivo, op, campos) => responder(archivo, op, campos));
  const opciones = { usuario, permisos: TODOS, porPagina: 2, signal: new AbortController().signal, leer, ...extra };
  return { leer: opciones.leer, listo: descargarViajesActivos(opciones) };
};
const abiertos = (leer) => leer.mock.calls.filter(([, op]) => op === 'getById').map(([, , campos]) => campos.trip_id);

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
    const conFallo = (error) => vi.fn(async (archivo, op, campos) => {
      if (campos.trip_id === '10') throw error;
      return responder(archivo, op, campos);
    });
    const uno = correr({ leer: conFallo(new Error('roto')) });
    await uno.listo;
    expect(abiertos(uno.leer)).toHaveLength(4);
    const corte = correr({ leer: conFallo(new ApiError({ mensaje: 'sin red', causa: CAUSA_ERROR.RED })) });
    await expect(corte.listo).rejects.toThrow();
    expect(abiertos(corte.leer)).toEqual(['10']);
  });

  it('no sigue después de cerrar sesión', async () => {
    const control = new AbortController();
    const leer = vi.fn(async (archivo, op, campos) => { control.abort(); return responder(archivo, op, campos); });
    await expect(correr({ signal: control.signal, leer }).listo).rejects.toThrow();
    expect(leer).toHaveBeenCalledTimes(1);
  });

  it('un viaje que nadie abrió y su lista se leen durante un corte', async () => {
    const copias = new Map();
    let hayRed = true;
    const red = async (url, { body }) => {
      if (!hayRed) throw new TypeError('Failed to fetch');
      const { op, ...campos } = Object.fromEntries(body);
      return new Response(JSON.stringify(responder(url, op, campos)));
    };
    vi.stubGlobal('fetch', vigilarFetch(red, API_BASE, {
      obtenerUsuario: () => 7,
      guardar: (llave, texto) => copias.set(llave, { texto, fecha: Date.now() }),
      leer: async (llave) => copias.get(llave) ?? null,
    }));
    await descargarViajesActivos({ usuario, permisos: TODOS, porPagina: 25, signal: new AbortController().signal });
    hayRed = false;

    expect((await obtenerViajePorId({ tripId: '12' })).trip.trip_id).toBe('12');
    expect((await obtenerViajes({ pestana: 2, pagina: 0, porPagina: 25, filtros: FILTROS_VACIOS, usuario })).viajes).toHaveLength(3);
    await expect(obtenerViajePorId({ tripId: '99' })).rejects.toThrow();
    vi.unstubAllGlobals();
  });
});
