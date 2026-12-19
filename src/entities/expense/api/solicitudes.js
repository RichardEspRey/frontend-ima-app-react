import { useQuery } from "@tanstack/react-query"
import { ENDPOINTS, post } from "../../../shared/api"
import { borrarGasto } from "./gastos"

/**
 * Raíz de las llaves de caché de las solicitudes de eliminación.
 *
 * @type {Array.<string>}
 */
export const LLAVE_SOLICITUDES = ["gastos", "solicitudes-eliminacion"]

/**
 * Los gastos que tienen una solicitud de eliminación pendiente.
 *
 * @endpoint POST solicitudes_gastos.php · op=pendientes_ids
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Set.<string>>} Los ids de gasto.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerIdsConSolicitud(opciones = {}) {
  const cuerpo = await post(ENDPOINTS.solicitudesGastos, "pendientes_ids", {}, { signal: opciones.signal })
  return new Set((cuerpo?.ids ?? []).map(String))
}

/**
 * Pide eliminar un gasto. Quién pide sale del `_usuario` que agrega `shared/api`.
 *
 * @endpoint POST solicitudes_gastos.php · op=crear
 * @param {object} parametros Datos de la solicitud.
 * @param {string} parametros.idGasto Gasto a eliminar.
 * @param {string} parametros.motivo Por qué.
 * @returns {Promise.<object>} La respuesta, con el `id` de la solicitud.
 * @throws {ApiError} Si ya hay una pendiente, el gasto no existe o falta el motivo.
 */
export function solicitarEliminacion({ idGasto, motivo }) {
  return post(ENDPOINTS.solicitudesGastos, "crear", { id_gasto: idGasto, motivo })
}

/**
 * Las solicitudes para quien revisa: pendientes, o resueltas en los últimos 30 días.
 *
 * @endpoint POST solicitudes_gastos.php · op=listar
 * @param {object} parametros Datos de la consulta.
 * @param {string} [parametros.estado] `pendiente` o `resueltas`.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array.<object>>} Las solicitudes, con su gasto.
 * @throws {ApiError} Si la sesión no puede revisarlas.
 */
export async function listarSolicitudes({ estado = "pendiente", signal } = {}) {
  const cuerpo = await post(ENDPOINTS.solicitudesGastos, "listar", { estado }, { signal })
  return cuerpo?.solicitudes ?? []
}

/**
 * Las solicitudes de quien tiene la sesión: pendientes y resueltas en 14 días.
 *
 * @endpoint POST solicitudes_gastos.php · op=mias
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array.<object>>} Las solicitudes.
 * @throws {ApiError} Si la petición falla.
 */
export async function misSolicitudes(opciones = {}) {
  const cuerpo = await post(ENDPOINTS.solicitudesGastos, "mias", {}, { signal: opciones.signal })
  return cuerpo?.solicitudes ?? []
}

/**
 * Aprueba o rechaza una solicitud. Aprobar exige que el gasto ya esté eliminado.
 *
 * @endpoint POST solicitudes_gastos.php · op=resolver
 * @param {object} parametros Datos de la decisión.
 * @param {string} parametros.id Solicitud.
 * @param {string} parametros.decision `aprobar` o `rechazar`.
 * @param {string} [parametros.nota] Nota para quien la pidió.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si ya se resolvió o el gasto sigue activo al aprobar.
 */
export function resolverSolicitud({ id, decision, nota = "" }) {
  return post(ENDPOINTS.solicitudesGastos, "resolver", { id, decision, nota })
}

/**
 * Aprueba una solicitud: elimina el gasto (si sigue activo) con el mismo deleteExpense del
 * botón de borrar y después la marca como aprobada.
 *
 * @param {object} parametros Datos de la aprobación.
 * @param {object} parametros.solicitud La solicitud, con `id`, `id_gasto` y `gasto.eliminado`.
 * @param {string} parametros.idUsuario Quién elimina.
 * @param {string} [parametros.nota] Nota para quien la pidió.
 * @returns {Promise.<object>} La respuesta de `resolver`.
 * @throws {ApiError} Si falla el borrado o la marca.
 */
export async function aprobarSolicitud({ solicitud, idUsuario, nota = "" }) {
  if (!solicitud.gasto?.eliminado) await borrarGasto({ idGasto: solicitud.id_gasto, idUsuario })
  return resolverSolicitud({ id: solicitud.id, decision: "aprobar", nota })
}

/**
 * Los gastos con solicitud pendiente, al día. Si el servidor todavía no tiene el archivo,
 * no reintenta y la tabla se ve como siempre.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function useIdsConSolicitud() {
  return useQuery({
    queryKey: [...LLAVE_SOLICITUDES, "pendientes-ids"],
    queryFn: ({ signal }) => obtenerIdsConSolicitud({ signal }),
    retry: false,
    meta: { silencioso: true },
  })
}

/**
 * Las solicitudes pendientes o resueltas, para la pestaña de revisión.
 *
 * @param {string} estado `pendiente` o `resueltas`.
 * @param {boolean} [habilitado] Si consulta.
 * @returns {object} El resultado de `useQuery`.
 */
export function useSolicitudes(estado, habilitado = true) {
  return useQuery({
    queryKey: [...LLAVE_SOLICITUDES, "lista", estado],
    queryFn: ({ signal }) => listarSolicitudes({ estado, signal }),
    enabled: habilitado,
    retry: false,
  })
}
