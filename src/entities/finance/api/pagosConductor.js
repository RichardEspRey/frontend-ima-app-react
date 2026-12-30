import { ENDPOINTS, esRechazoDeApi, postExito, postLista } from "../../../shared/api"
import { TIMEOUT_ENVIO_MS } from "../../../shared/config/env"

/**
 * Los pagos a conductores, un renglón por viaje y conductor.
 *
 * @endpoint POST formularios.php · op=All_paymentDrivers
 * @returns {Promise.<Array>} Los renglones.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerPagosConductores() {
  return postLista(ENDPOINTS.formularios, "All_paymentDrivers")
}

/**
 * Marca como pagado el ticket de un operador en un viaje. En un viaje en equipo el otro sigue igual.
 *
 * @endpoint POST formularios.php · op=update_ticket_pago
 * @param {object} pago Lo que se paga.
 * @param {(string|number)} pago.tripId El viaje.
 * @param {(string|number)} pago.conductorId El operador.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function marcarTicketPagado({ tripId, conductorId }) {
  return postExito(ENDPOINTS.formularios, "update_ticket_pago", { trip_id: tripId, driver_id: conductorId })
}

/**
 * Manda un aviso al teléfono de un operador. Que la API conteste que no se pudo
 * —por ejemplo, porque la persona no tiene la app— no es un fallo de quien paga.
 *
 * @endpoint POST Mobile.php · op=send_push
 * @param {object} aviso Datos del aviso.
 * @param {string} aviso.conductorId A quién va.
 * @param {string} aviso.titulo Título.
 * @param {string} aviso.mensaje Texto.
 * @returns {Promise.<void>} Termina cuando la API contesta.
 * @throws {ApiError} Si no hubo conexión.
 */
export async function avisarAConductor({ conductorId, titulo, mensaje }) {
  try {
    await postExito(ENDPOINTS.movil, "send_push", { driver_id: conductorId, title: titulo, body: mensaje })
  } catch (error) {
    if (!esRechazoDeApi(error)) throw error
  }
}

/**
 * La tarifa por milla de cada conductor.
 *
 * @endpoint POST formularios.php · op=get_millasDriver
 * @returns {Promise.<Array>} Un renglón por conductor.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerTarifasConductor() {
  return postLista(ENDPOINTS.formularios, "get_millasDriver")
}

/**
 * Guarda las tarifas por milla de todos los conductores.
 *
 * @endpoint POST formularios.php · op=I_update_millasDriverBulk
 * @param {Array.<{driver_id: string, valor_milla: number}>} tarifas Las tarifas.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el guardado.
 */
export function guardarTarifasConductor(tarifas) {
  return postExito(ENDPOINTS.formularios, "I_update_millasDriverBulk", { items: tarifas })
}

/**
 * El ticket de pago de un viaje, con sus etapas y lo que ya se había guardado.
 *
 * @endpoint POST formularios.php · op=get_ticket_pago
 * @param {object} consulta Datos de la consulta.
 * @param {string} consulta.tripId El viaje.
 * @param {string} [consulta.conductorId] El conductor, si el viaje tiene varios.
 * @returns {Promise.<(object|undefined)>} El ticket.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerTicketPago({ tripId, conductorId }) {
  const { data } = await postExito(ENDPOINTS.formularios, "get_ticket_pago", {
    trip_id: tripId,
    ...(conductorId ? { driver_id: conductorId } : {}),
  })
  return data
}

/**
 * Autoriza el pago de un viaje.
 *
 * @endpoint POST formularios.php · op=send_ticket_pago
 * @param {object} ticket Los campos del ticket.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la autorización.
 */
export function autorizarTicketPago(ticket) {
  return postExito(ENDPOINTS.formularios, "send_ticket_pago", ticket, { timeoutMs: TIMEOUT_ENVIO_MS })
}
