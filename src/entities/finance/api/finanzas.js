import { useQuery } from "@tanstack/react-query"
import { ENDPOINTS, postExito, postLista } from "../../../shared/api"
import { esquemaViajeFinanzas, normalizarLista } from "../model/finanzas"

/**
 * Llave de caché de los viajes vistos desde finanzas.
 *
 * @type {Array.<string>}
 */
export const LLAVE_FINANZAS = ["finanzas", "viajes"]

/**
 * Trae los viajes con su cobro y sus etapas anidadas.
 *
 * @endpoint POST formularios.php · op=All_finanzas
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Los viajes normalizados.
 * @throws {ApiError} Si la API falla.
 */
export async function obtenerViajesFinanzas(opciones = {}) {
  const filas = await postLista(ENDPOINTS.formularios, "All_finanzas", { signal: opciones.signal })
  const { validos, descartados } = normalizarLista(filas, esquemaViajeFinanzas)

  if (descartados > 0) {
    console.warn(`formularios.php#All_finanzas descartó ${descartados} viaje(s).`)
  }

  return validos
}

/**
 * Viajes de finanzas, cacheados.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function useViajesFinanzas() {
  return useQuery({
    queryKey: LLAVE_FINANZAS,
    queryFn: ({ signal }) => obtenerViajesFinanzas({ signal }),
  })
}

/**
 * Los viajes con sus etapas por cobrar, tal como los entrega la API. La pantalla
 * de ventas edita cada etapa, así que arma sus propios campos.
 *
 * @endpoint POST formularios.php · op=All_finanzas
 * @returns {Promise.<Array>} Los viajes.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerFilasVentas() {
  return postLista(ENDPOINTS.formularios, "All_finanzas")
}

/**
 * Las compañías que aparecen en el filtro de ventas.
 *
 * @endpoint POST formularios.php · op=get_all_companies
 * @returns {Promise.<Array>} Las compañías.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerCompaniasVentas() {
  return postLista(ENDPOINTS.formularios, "get_all_companies")
}

/**
 * Guarda de una vez los cobros editados de varias etapas.
 *
 * @endpoint POST formularios.php · op=I_pago_stage_bulk
 * @param {Array} cobros Una entrada por etapa, como la arma `buildPayloadItem`.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el guardado.
 */
export function registrarCobrosEtapas(cobros) {
  return postExito(ENDPOINTS.formularios, "I_pago_stage_bulk", { items: cobros })
}

/**
 * Ingresos y costos de cada viaje, para margen y residuos.
 *
 * @endpoint POST trips.php · op=residuo_trip
 * @returns {Promise.<Array>} Los viajes.
 * @throws {ApiError} Si la petición falla o la API no la confirma.
 */
export async function obtenerCostosDeViajes() {
  const { data } = await postExito(ENDPOINTS.trips, "residuo_trip")
  return Array.isArray(data) ? data : []
}
