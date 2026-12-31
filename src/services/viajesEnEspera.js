import { useAuthStore } from '../store/useAuthStore';
import { etapasPorEliminar, fusionarViaje } from '../utils/choquesViaje';
import { esFaltaDeConexion, mensajeDeError } from '../utils/errores';
import { viajeAFormulario } from '../utils/viajeFormulario';
import { guardarInvoices, guardarViaje, obtenerViaje } from './viajes';

const BASE = 'ima-espera';
const ALMACEN = 'viajes';

export const ESTADO = { ESPERA: 'espera', CHOQUE: 'choque', DETENIDO: 'detenido' };

export const RUTA_POR_OP = {
  Update: '/edit-trip',
  Update_complete: '/edit-trip-complete',
  UpdateUpcoming: '/edit-trip-upcoming',
};

const oyentes = new Set();
export const escucharEspera = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};

const pedir = (peticion) => new Promise((resolver, rechazar) => {
  peticion.onsuccess = () => resolver(peticion.result);
  peticion.onerror = () => rechazar(peticion.error);
});

const conAlmacen = async (modo, usar) => {
  const apertura = indexedDB.open(BASE, 1);
  apertura.onupgradeneeded = () => apertura.result.createObjectStore(ALMACEN, { keyPath: 'llave' });
  const base = await pedir(apertura);
  try {
    const transaccion = base.transaction(ALMACEN, modo);
    const terminada = new Promise((resolver, rechazar) => {
      transaccion.oncomplete = resolver;
      transaccion.onabort = () => rechazar(transaccion.error);
    });
    const resultado = await pedir(usar(transaccion.objectStore(ALMACEN)));
    await terminada;
    return resultado;
  } finally {
    base.close();
  }
};

const usuarioActual = () => useAuthStore.getState().user?.id;
const llaveDe = (tripId, usuario = usuarioActual()) => `${usuario}:${tripId}`;
const anunciar = () => oyentes.forEach((avisar) => avisar());

export const ponerEnEspera = async (viaje) => {
  const usuario = String(usuarioActual());
  await conAlmacen('readwrite', (almacen) => almacen.put({
    estado: ESTADO.ESPERA, mensaje: '', creado: Date.now(), ...viaje, usuario, llave: llaveDe(viaje.tripId, usuario),
  }));
  navigator.storage?.persist?.();
  anunciar();
};

export const quitarDeEspera = async (llave) => {
  await conAlmacen('readwrite', (almacen) => almacen.delete(llave));
  anunciar();
};

export const viajesEnEspera = async (usuario) => {
  const todos = await conAlmacen('readonly', (almacen) => almacen.getAll());
  return todos.filter((viaje) => viaje.usuario === String(usuario)).sort((a, b) => a.creado - b.creado);
};

const enEsperaDe = async (tripId) => {
  try {
    return await conAlmacen('readonly', (almacen) => almacen.get(llaveDe(tripId)));
  } catch {
    return null;
  }
};

export const olvidarEspera = async (tripId) => {
  const viaje = await enEsperaDe(tripId);
  if (viaje && viaje.estado !== ESTADO.DETENIDO) await quitarDeEspera(viaje.llave);
};

export const abrirViaje = async (tripId, opciones) => {
  const viaje = await enEsperaDe(tripId);
  if (viaje?.etapas && viaje.estado !== ESTADO.DETENIDO) {
    return { respuesta: viaje.base, formulario: { datos: viaje.datos, etapas: viaje.etapas } };
  }
  const respuesta = await obtenerViaje(tripId);
  return { respuesta, formulario: viajeAFormulario(respuesta, opciones) };
};

export const estadoImpide = (op, ahora, antes) =>
  op === 'UpdateUpcoming' ? ahora !== antes : ahora === 'Completed' && antes !== 'Completed';

export const juntarConServidor = async ({ op, tripId, base, datos, etapas, elecciones, nombrar }, { obtener = obtenerViaje } = {}) => {
  const actual = await obtener(tripId, { reciente: true });
  if (estadoImpide(op, actual.trip.status, base.trip.status)) {
    throw new Error(`El viaje cambió a ${actual.trip.status} mientras lo editabas y no se guardaron tus cambios.`);
  }
  const opciones = { conTransnacional: 'is_transnational' in datos };
  const fusion = fusionarViaje({
    base: viajeAFormulario(base, opciones),
    mio: { datos, etapas },
    suyo: viajeAFormulario(actual, opciones),
    elecciones,
    nombrar,
  });
  return { ...fusion, eliminadas: etapasPorEliminar(actual.etapas, fusion.etapas) };
};

export const enviarEnEspera = async (viaje, { obtener = obtenerViaje, guardar = guardarViaje, enviarInvoices = guardarInvoices } = {}) => {
  try {
    if (viaje.invoices) {
      await enviarInvoices(viaje.tripId, viaje.invoices);
      return { enviado: true, conservados: [] };
    }
    const fusion = await juntarConServidor(viaje, { obtener });
    if (fusion.choques.length > 0) {
      return { cambios: { estado: ESTADO.CHOQUE, mensaje: 'Otra persona cambió lo mismo que tú.' } };
    }
    const { invoicesPendientes } = await guardar({ op: viaje.op, tripId: viaje.tripId, ...fusion });
    if (invoicesPendientes) return { cambios: { invoices: invoicesPendientes, base: null, datos: null, etapas: null } };
    return { enviado: true, conservados: fusion.conservados };
  } catch (error) {
    if (esFaltaDeConexion(error)) return { sinRed: true };
    return { cambios: { estado: ESTADO.DETENIDO, mensaje: mensajeDeError(error) } };
  }
};

let enviando = false;

export const enviarPendientes = async (usuario, { abierta = () => false } = {}) => {
  const enviados = [];
  const enviar = async () => {
    for (const viaje of await viajesEnEspera(usuario)) {
      if (viaje.estado !== ESTADO.ESPERA || abierta(viaje.tripId)) continue;
      if (String(usuarioActual()) !== String(usuario)) return;
      const resultado = await enviarEnEspera(viaje);
      if (resultado.sinRed) return;
      if (resultado.enviado) {
        await quitarDeEspera(viaje.llave);
        enviados.push({ llave: viaje.llave, titulo: viaje.titulo, conservados: resultado.conservados });
      } else {
        await ponerEnEspera({ ...viaje, ...resultado.cambios });
      }
    }
  };
  if (enviando) return enviados;
  enviando = true;
  try {
    if (navigator.locks) await navigator.locks.request('ima-viajes-en-espera', { ifAvailable: true }, (candado) => (candado ? enviar() : null));
    else await enviar();
  } finally {
    enviando = false;
  }
  return enviados;
};
