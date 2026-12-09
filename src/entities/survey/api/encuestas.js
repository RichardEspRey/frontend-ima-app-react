import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ENDPOINTS, post } from "../../../shared/api"

/**
 * Raíz de las llaves de caché de encuestas.
 *
 * @type {Array.<string>}
 */
export const LLAVE_ENCUESTAS = ["encuestas"]

/**
 * Las encuestas que pide una acción en un contexto, con los calificados que faltan.
 *
 * @endpoint POST encuestas.php · op=paraEvento
 * @param {string} evento Un valor de `EVENTO_ENCUESTA`.
 * @param {number} contextoId El registro, por ejemplo el `trip_id`.
 * @returns {Promise.<Array>} Las encuestas, cada una con `puede_responder` y `sujetos`.
 * @throws {ApiError} Si la petición falla.
 */
export async function encuestasParaEvento(evento, contextoId) {
  const respuesta = await post(ENDPOINTS.encuestas, "paraEvento", { evento, contexto_id: contextoId })
  return respuesta.encuestas ?? []
}

/**
 * Guarda una encuesta llenada para uno o varios calificados; todo o nada.
 *
 * @endpoint POST encuestas.php · op=guardar
 * @param {object} datos Lo que se guarda.
 * @param {number} datos.encuestaId La encuesta.
 * @param {number} datos.contextoId El registro.
 * @param {Array.<object>} datos.envios Salida de `armarEnvios`.
 * @returns {Promise.<object>} La respuesta, con los `ids` creados.
 * @throws {ApiError} Si falta permiso, una respuesta, o ya estaba contestada.
 */
export function guardarEncuesta({ encuestaId, contextoId, envios }) {
  return post(ENDPOINTS.encuestas, "guardar", { encuesta_id: encuestaId, contexto_id: contextoId, envios })
}

/**
 * Lo que falta responder de todas las encuestas activas.
 *
 * @endpoint POST encuestas.php · op=pendientes
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Las filas pendientes.
 * @throws {ApiError} Si falta el permiso `encuestas_ver`.
 */
export async function obtenerPendientes(opciones = {}) {
  return (await post(ENDPOINTS.encuestas, "pendientes", {}, opciones)).pendientes ?? []
}

/**
 * Una página de respuestas con su promedio.
 *
 * @endpoint POST encuestas.php · op=respondidas
 * @param {object} filtros Página y filtros.
 * @param {number} filtros.pagina Página, empezando en cero.
 * @param {number} filtros.porPagina Tamaño de página.
 * @param {number} [filtros.encuestaId] Solo una encuesta.
 * @param {number} [filtros.sujetoId] Solo un calificado.
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<{total: number, respuestas: Array}>} La página y el total. Cada
 *   respuesta trae `completa` (si su viaje ya tiene todas las encuestas del rating; `null`
 *   si la encuesta no cuenta para ninguno) y `faltan` (los nombres de las que faltan).
 * @throws {ApiError} Si falta el permiso `encuestas_ver`.
 */
export async function obtenerRespondidas({ pagina, porPagina, encuestaId, sujetoId }, opciones = {}) {
  const respuesta = await post(
    ENDPOINTS.encuestas,
    "respondidas",
    { pagina, por_pagina: porPagina, encuesta_id: encuestaId, sujeto_id: sujetoId },
    opciones,
  )
  return { total: respuesta.total ?? 0, respuestas: respuesta.respuestas ?? [] }
}

/**
 * Una respuesta pregunta por pregunta.
 *
 * @endpoint POST encuestas.php · op=detalle
 * @param {number} respuestaId La respuesta.
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Cada pregunta con su categoría y la opción elegida.
 * @throws {ApiError} Si falta el permiso `encuestas_ver`.
 */
export async function obtenerDetalle(respuestaId, opciones = {}) {
  return (await post(ENDPOINTS.encuestas, "detalle", { respuesta_id: respuestaId }, opciones)).valores ?? []
}

/**
 * La calificación de cada calificado: promedio de sus últimas evaluaciones.
 *
 * @endpoint POST encuestas.php · op=calificaciones
 * @param {string} sujetoTipo Por ejemplo `conductor`.
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Una fila por calificado, con `calificacion` (sobre la base del
 *   modelo), `evaluaciones` y `ejes` (promedio 1–5 por categoría).
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerCalificaciones(sujetoTipo, opciones = {}) {
  return (await post(ENDPOINTS.encuestas, "calificaciones", { sujeto_tipo: sujetoTipo }, opciones)).calificaciones ?? []
}

/**
 * La calificación de un sujeto con sus últimas evaluaciones y, por eje del radar,
 * los valores que lo forman.
 *
 * @endpoint POST encuestas.php · op=perfil
 * @param {number} sujetoId El calificado.
 * @param {string} sujetoTipo Por ejemplo `conductor`.
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<object>} `base`, `ventana`, `calificacion`, `evaluaciones`,
 *   `incompletas` y `ejes`; cada valor de un eje trae su `desglose` por encuesta.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerPerfil(sujetoId, sujetoTipo, opciones = {}) {
  return post(ENDPOINTS.encuestas, "perfil", { sujeto_id: sujetoId, sujeto_tipo: sujetoTipo }, opciones)
}

/**
 * Las encuestas activas con sus preguntas y opciones.
 *
 * @endpoint POST encuestas.php · op=catalogo
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Las encuestas.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerCatalogo(opciones = {}) {
  return (await post(ENDPOINTS.encuestas, "catalogo", {}, opciones)).encuestas ?? []
}

/**
 * El catálogo de encuestas, cacheado.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function useCatalogoEncuestas() {
  return useQuery({
    queryKey: [...LLAVE_ENCUESTAS, "catalogo"],
    queryFn: ({ signal }) => obtenerCatalogo({ signal }),
  })
}

/**
 * Las encuestas pendientes.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function usePendientesEncuestas() {
  return useQuery({
    queryKey: [...LLAVE_ENCUESTAS, "pendientes"],
    queryFn: ({ signal }) => obtenerPendientes({ signal }),
  })
}

/**
 * Una página de respuestas.
 *
 * @param {object} filtros Los mismos de `obtenerRespondidas`.
 * @returns {object} El resultado de `useQuery`.
 */
export function useRespondidasEncuestas(filtros) {
  return useQuery({
    queryKey: [...LLAVE_ENCUESTAS, "respondidas", filtros],
    queryFn: ({ signal }) => obtenerRespondidas(filtros, { signal }),
    placeholderData: (anterior) => anterior,
  })
}

/**
 * El detalle de una respuesta; solo se pide cuando se abre.
 *
 * @param {number} respuestaId La respuesta.
 * @param {boolean} habilitada Si ya se desplegó.
 * @returns {object} El resultado de `useQuery`.
 */
export function useDetalleEncuesta(respuestaId, habilitada) {
  return useQuery({
    queryKey: [...LLAVE_ENCUESTAS, "detalle", respuestaId],
    queryFn: ({ signal }) => obtenerDetalle(respuestaId, { signal }),
    enabled: Boolean(habilitada),
  })
}

/**
 * El detalle de la calificación de un sujeto; solo se pide si hay a quién.
 *
 * @param {?number} sujetoId El calificado.
 * @param {string} [sujetoTipo] Por ejemplo `conductor`.
 * @returns {object} El resultado de `useQuery`.
 */
export function usePerfilCalificacion(sujetoId, sujetoTipo = "conductor") {
  return useQuery({
    queryKey: [...LLAVE_ENCUESTAS, "perfil", sujetoTipo, sujetoId],
    queryFn: ({ signal }) => obtenerPerfil(sujetoId, sujetoTipo, { signal }),
    enabled: Boolean(sujetoId),
  })
}

/**
 * Las calificaciones de un tipo de calificado.
 *
 * @param {string} [sujetoTipo] Por ejemplo `conductor`.
 * @param {object} [opciones] Ajustes.
 * @param {boolean} [opciones.habilitada] Si se pide; por omisión sí.
 * @returns {object} El resultado de `useQuery`.
 */
export function useCalificaciones(sujetoTipo = "conductor", { habilitada = true } = {}) {
  return useQuery({
    queryKey: [...LLAVE_ENCUESTAS, "calificaciones", sujetoTipo],
    queryFn: ({ signal }) => obtenerCalificaciones(sujetoTipo, { signal }),
    enabled: habilitada,
  })
}

/**
 * Guarda una encuesta y refresca pendientes, respondidas y calificaciones.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useGuardarEncuesta() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: guardarEncuesta,
    onSettled: () => cliente.invalidateQueries({ queryKey: LLAVE_ENCUESTAS }),
  })
}
