import { ENDPOINTS, esRechazoDeApi, postExito, postLista } from "../../../shared/api"
import { anioCorto, normalizarGalonesIfta } from "../model/ifta"

/**
 * Trae los galones cargados por estado y periodo.
 *
 * @endpoint POST IFTA.php · op=galones_ifta
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array.<{estado: string, periodo: string, galones: number}>>} Los registros.
 * @throws {ApiError} Si la API falla.
 */
export async function obtenerGalonesIfta(opciones = {}) {
  const filas = await postLista(ENDPOINTS.ifta, "galones_ifta", { signal: opciones.signal })
  return normalizarGalonesIfta(filas)
}

/**
 * Trae las cargas de diesel que forman los galones de un estado en un periodo.
 *
 * Un viaje puede tener varias cargas, así que puede aparecer más de una vez.
 *
 * @endpoint POST IFTA.php · op=galones_ifta_detalle
 * @param {object} filtros Qué detalle pedir.
 * @param {string} filtros.estado El estado; vacío para las cargas sin estado.
 * @param {string} filtros.periodo El periodo; vacío para las cargas sin periodo.
 * @param {AbortSignal} [filtros.signal] Señal de cancelación.
 * @returns {Promise.<Array.<{trip_number: string, galones: number}>>} Las cargas.
 * @throws {ApiError} Si la API falla.
 */
export function obtenerDetalleGalonesIfta({ estado, periodo, signal }) {
  return postLista(ENDPOINTS.ifta, "galones_ifta_detalle", {
    payload: { estado: estado ?? "", periodo: periodo ?? "" },
    signal,
  })
}

/**
 * Trae las millas por estado y por unidad, con filtros opcionales.
 *
 * El número de viaje se reinicia cada año, así que el rango de viajes va con el año,
 * en dos dígitos como lo guarda la base. Los filtros vacíos no se mandan.
 *
 * @endpoint POST IFTA.php · op=millas_unidades
 * @param {object} [filtros] Ajustes de la consulta.
 * @param {string} [filtros.anio] Año, de dos o cuatro dígitos.
 * @param {string} [filtros.viajeDesde] Primer número de viaje.
 * @param {string} [filtros.viajeHasta] Último número de viaje.
 * @param {AbortSignal} [filtros.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Una fila por estado y unidad.
 * @throws {ApiError} Si la API falla.
 */
export function obtenerMillasUnidades({ anio, viajeDesde, viajeHasta, signal } = {}) {
  const campos = {
    year: anioCorto(anio),
    trip_from: String(viajeDesde ?? "").trim(),
    trip_to: String(viajeHasta ?? "").trim(),
  }
  return postLista(ENDPOINTS.ifta, "millas_unidades", {
    payload: Object.fromEntries(Object.entries(campos).filter(([, valor]) => valor)),
    signal,
  })
}

/**
 * Los viajes con sus millas por estado.
 *
 * @endpoint POST IFTA.php · op=get_ifta_trips
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Los viajes.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerViajesIfta({ signal } = {}) {
  return postLista(ENDPOINTS.ifta, "get_ifta_trips", { signal })
}

/**
 * El total de millas por estado.
 *
 * @endpoint POST IFTA.php · op=get_ifta_totals_by_state
 * @param {object} filtros Lo que entrega `filtrosTotalesIfta`.
 * @returns {Promise.<Array.<{state: string, total: number}>>} Los totales.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerTotalesPorEstado(filtros) {
  const { data } = await postExito(ENDPOINTS.ifta, "get_ifta_totals_by_state", filtros)
  return data
}

/**
 * Los viajes que componen el total de un estado.
 *
 * @endpoint POST IFTA.php · op=get_ifta_trips_by_state
 * @param {object} consulta Datos de la consulta.
 * @param {string} consulta.estado El estado.
 * @param {object} consulta.filtros Los mismos filtros con que se pidió el total.
 * @returns {Promise.<Array>} Los viajes del estado.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerViajesDeEstado({ estado, filtros }) {
  const { data } = await postExito(ENDPOINTS.ifta, "get_ifta_trips_by_state", { state: estado, ...filtros })
  return data
}

/**
 * Las millas por estado capturadas en un viaje.
 *
 * @endpoint POST IFTA.php · op=get_ifta_states
 * @param {string} tripId El viaje.
 * @returns {Promise.<Array>} Los renglones; vacío si no hay.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerEstadosDeViaje(tripId) {
  return postLista(ENDPOINTS.ifta, "get_ifta_states", { payload: { trip_id: tripId } })
}

/**
 * Guarda las millas por estado de un viaje.
 *
 * @endpoint POST IFTA.php · op=insert_ifta
 * @param {object} datos Datos del guardado.
 * @param {string} datos.tripId El viaje.
 * @param {Array} datos.estados Los renglones.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el guardado.
 */
export function guardarEstadosDeViaje({ tripId, estados }) {
  return postExito(ENDPOINTS.ifta, "insert_ifta", { trip_id: tripId, states: estados })
}

/**
 * Quita un estado de un viaje.
 *
 * @endpoint POST IFTA.php · op=delete_ifta_state
 * @param {object} datos Datos del renglón.
 * @param {string} datos.id El renglón.
 * @param {string} datos.tripId El viaje.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function eliminarEstadoDeViaje({ id, tripId }) {
  return postExito(ENDPOINTS.ifta, "delete_ifta_state", { id, trip_id: tripId })
}

/**
 * Quita todas las millas de un viaje. Que la API diga que no había nada que
 * quitar no es un fallo; quedarse sin conexión, sí.
 *
 * @endpoint POST IFTA.php · op=delete_ifta_trip
 * @param {string} tripId El viaje.
 * @returns {Promise.<void>} Termina cuando la API contesta.
 * @throws {ApiError} Si no hubo conexión.
 */
export async function eliminarMillasDeViaje(tripId) {
  try {
    await postExito(ENDPOINTS.ifta, "delete_ifta_trip", { trip_id: tripId })
  } catch (error) {
    if (!esRechazoDeApi(error)) throw error
  }
}
