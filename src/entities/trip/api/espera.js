import { useQuery } from "@tanstack/react-query"
import { CONSULTA_DE_EDITOR, esFaltaDeConexion, mensajeDeError } from "../../../shared/api"
import { useAuthStore } from "../../session"
import { etapasPorEliminar, fusionarViaje } from "../model/choques"
import { viajeAFormulario } from "../model/viajeFormulario"
import { OP_GUARDADO, guardarInvoices, guardarViajeEditado, obtenerViajePorId } from "./edicion"

const BASE = 'ima-espera';
const ALMACEN = 'viajes';

/**
 * En qué va un viaje en espera: por enviar, con un choque por resolver, o rechazado.
 *
 * @readonly
 * @enum {string}
 */
export const ESTADO = { ESPERA: 'espera', CHOQUE: 'choque', DETENIDO: 'detenido' };

/**
 * La pantalla en la que se edita un viaje, según con qué operación se guarda.
 *
 * @readonly
 * @type {object}
 */
export const RUTA_POR_OP = {
  [OP_GUARDADO.NORMAL]: '/edit-trip',
  [OP_GUARDADO.COMPLETO]: '/edit-trip-complete',
  [OP_GUARDADO.PROXIMO]: '/edit-trip-upcoming',
};

const oyentes = new Set();
/**
 * Avisa cuando cambia la lista de viajes en espera.
 *
 * @param {Function} avisar Qué llamar.
 * @returns {Function} Para dejar de escuchar.
 */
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

/**
 * Guarda un viaje en la computadora, con sus archivos, para enviarlo cuando haya conexión.
 *
 * Hay uno por viaje y persona: volver a guardar el mismo lo sustituye.
 *
 * @param {object} viaje `{op, tripId, titulo, base, datos, etapas}`, o `invoices` si solo faltan las facturas.
 * @returns {Promise.<void>} Cuando termina.
 * @throws {Error} Si no se pudo guardar; no se debe dar por hecho.
 */
export const ponerEnEspera = async (viaje) => {
  const usuario = String(usuarioActual());
  await conAlmacen('readwrite', (almacen) => almacen.put({
    estado: ESTADO.ESPERA, mensaje: '', creado: Date.now(), ...viaje, usuario, llave: llaveDe(viaje.tripId, usuario),
  }));
  navigator.storage?.persist?.();
  anunciar();
};

/**
 * Quita un viaje de la espera.
 *
 * @param {string} llave La del viaje.
 * @returns {Promise.<void>} Cuando termina.
 */
export const quitarDeEspera = async (llave) => {
  await conAlmacen('readwrite', (almacen) => almacen.delete(llave));
  anunciar();
};

/**
 * Los viajes en espera de una persona, del más viejo al más nuevo.
 *
 * @param {(string|number)} usuario Su id.
 * @returns {Promise.<Array>} La lista.
 */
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

/**
 * Quita de la espera un viaje que se acaba de guardar bien.
 *
 * @param {string} tripId El viaje.
 * @returns {Promise.<void>} Cuando termina.
 */
export const olvidarEspera = async (tripId) => {
  const viaje = await enEsperaDe(tripId);
  if (viaje && viaje.estado !== ESTADO.DETENIDO) await quitarDeEspera(viaje.llave);
};

/**
 * Trae un viaje para editarlo; si tiene cambios en espera, los trae en `enEspera`.
 *
 * @param {object} parametros Datos de la consulta.
 * @param {string} parametros.tripId El viaje.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<object>} La respuesta de `getById`, con `enEspera` si lo hay.
 */
export const abrirViaje = async ({ tripId, signal }) => {
  const viaje = await enEsperaDe(tripId);
  if (viaje?.etapas && viaje.estado !== ESTADO.DETENIDO) {
    return { ...viaje.base, enEspera: { datos: viaje.datos, etapas: viaje.etapas } };
  }
  return obtenerViajePorId({ tripId, signal });
};

/**
 * Indica si el viaje cambió de estado de forma que ya no se debe guardar encima.
 *
 * @param {string} op Con qué operación se guarda.
 * @param {string} ahora El estado actual.
 * @param {string} antes El que tenía al abrirlo.
 * @returns {boolean} `true` si hay que detenerse.
 */
export const estadoImpide = (op, ahora, antes) =>
  op === OP_GUARDADO.PROXIMO ? ahora !== antes : ahora === 'Completed' && antes !== 'Completed';

/**
 * Lee el viaje como está ahora y lo junta con los cambios propios.
 *
 * @param {object} viaje Lo que se quiere guardar.
 * @param {string} viaje.op Un valor de `OP_GUARDADO`.
 * @param {string} viaje.tripId El viaje.
 * @param {object} viaje.base La respuesta de `getById` al abrirlo.
 * @param {object} viaje.datos Los campos del formulario.
 * @param {Array} viaje.etapas Las etapas del formulario.
 * @param {object} [viaje.elecciones] Lo elegido en cada choque.
 * @param {Function} [viaje.nombrar] El de `crearNombrador`.
 * @param {object} [servicios] Para sustituirlos en las pruebas.
 * @param {Function} [servicios.obtener] Lee el viaje.
 * @returns {Promise.<object>} Lo de `fusionarViaje` más `eliminadas`.
 * @throws {Error} Si ya no se puede guardar o no hay conexión.
 */
export const juntarConServidor = async ({ op, tripId, base, datos, etapas, elecciones, nombrar }, { obtener = obtenerViajePorId } = {}) => {
  const actual = await obtener({ tripId, reciente: true });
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

/**
 * Intenta enviar un viaje en espera. No falla: dice qué pasó.
 *
 * @param {object} viaje El de {@link viajesEnEspera}.
 * @param {object} [servicios] Para sustituirlos en las pruebas.
 * @param {Function} [servicios.obtener] Lee el viaje.
 * @param {Function} [servicios.guardar] Lo guarda.
 * @param {Function} [servicios.enviarInvoices] Guarda solo las facturas.
 * @returns {Promise.<object>} `{enviado, conservados}`, `{sinRed}` o `{cambios}` por anotarle.
 */
export const enviarEnEspera = async (viaje, { obtener = obtenerViajePorId, guardar = guardarViajeEditado, enviarInvoices = guardarInvoices } = {}) => {
  try {
    if (viaje.invoices) {
      await enviarInvoices({ tripId: viaje.tripId, etapas: viaje.invoices });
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

/**
 * Envía los viajes en espera de una persona, uno por uno.
 *
 * El seguro es doble: `enviando` para esta ventana y `navigator.locks` para otras. Sin él, dos
 * avisos de que volvió la red mandan el mismo viaje dos veces.
 *
 * @param {(string|number)} usuario Su id.
 * @param {object} [opciones] Ajustes.
 * @param {Function} [opciones.abierta] Recibe un id y dice si se está editando; esos se saltan.
 * @returns {Promise.<Array>} Los enviados, `{llave, titulo, conservados}`.
 */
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

/**
 * Llave de caché del detalle de un viaje próximo.
 *
 * @param {string} tripId Viaje a consultar.
 * @returns {Array} La llave para `useQuery`.
 */
export const llaveViajeUpcoming = (tripId) => ["dispatch", "upcoming", tripId]

/**
 * Detalle de un viaje próximo. No consulta hasta tener un id.
 *
 * @param {string} tripId Viaje a consultar.
 * @returns {object} El resultado de `useQuery`.
 */
export function useViajeUpcoming(tripId) {
  return useQuery({
    queryKey: llaveViajeUpcoming(tripId),
    enabled: Boolean(tripId),
    queryFn: ({ signal }) => abrirViaje({ tripId, signal }),
    ...CONSULTA_DE_EDITOR,
  })
}
