import { ENDPOINTS, esFaltaDeConexion, post } from "../../../shared/api"
import { format } from "date-fns"
import { archivosNuevos, etapaParaGuardar } from "../model/edicion"

/**
 * Trae un viaje con sus etapas, documentos y paradas.
 *
 * @endpoint POST new_trips.php · op=getById
 * @param {object} parametros Datos de la consulta.
 * @param {string} parametros.tripId Viaje a consultar.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @param {boolean} [parametros.reciente=false] Si no sirve una copia guardada sin conexión.
 * @returns {Promise.<object>} La respuesta completa, con `trip` y `etapas`.
 * @throws {ApiError} Si la API falla o el viaje no existe.
 */
export async function obtenerViajePorId({ tripId, signal, reciente = false }) {
  const cuerpo = await post(ENDPOINTS.nuevosViajes, "getById", { trip_id: tripId }, { signal, sinCopia: reciente })
  if (!cuerpo?.trip) throw new Error("El viaje no existe o ya no está disponible.")
  return cuerpo
}

/**
 * Las tres formas de guardar un viaje, según desde qué pantalla se edite.
 *
 * Son operaciones distintas del mismo endpoint: cada una acepta editar unas
 * cosas y no otras. `Update_complete` es la que no tiene restricciones.
 *
 * @readonly
 * @enum {string}
 */
export const OP_GUARDADO = {
  PROXIMO: "UpdateUpcoming",
  NORMAL: "Update",
  COMPLETO: "Update_complete",
}

/**
 * Guarda los cambios de un viaje, con sus etapas y sus archivos nuevos.
 *
 * Los campos escalares del viaje van sueltos, las etapas como JSON, y cada
 * archivo nuevo en un campo propio nombrado por su posición.
 *
 * @endpoint POST new_trips.php · op=UpdateUpcoming | Update | Update_complete
 * @param {object} parametros Datos del guardado.
 * @param {string} parametros.tripId Viaje a actualizar.
 * @param {string} [parametros.op] Un valor de `OP_GUARDADO`; por omisión, el de próximos.
 * @param {object} parametros.datosViaje Campos del viaje.
 * @param {Array} parametros.etapas Las etapas en pantalla.
 * @param {Array} [parametros.eliminadas] Los ids de las etapas a borrar, de `etapasPorEliminar`.
 * @param {Function} [parametros.alSubir] Recibe cuánto va de la subida, si lleva archivos.
 * @param {Function} parametros.formatearFecha Convierte una fecha al formato de la API.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el guardado.
 */
export function guardarViajeUpcoming({
  tripId,
  op = OP_GUARDADO.PROXIMO,
  datosViaje,
  etapas,
  eliminadas = [],
  formatearFecha,
  alSubir,
}) {
  return post(ENDPOINTS.nuevosViajes, op, {
    trip_id: tripId,
    ...datosViaje,
    etapas: etapas.map((etapa) => etapaParaGuardar(etapa, formatearFecha)),
    ...(eliminadas.length ? { deleted_stage_ids: eliminadas } : {}),
    ...archivosNuevos(etapas),
  }, { alSubir })
}

/**
 * Guarda los números de factura de las etapas de un viaje.
 *
 * Va aparte del guardado del viaje porque vive en otro endpoint. Que falle no
 * invalida lo ya guardado, así que quien la llama decide si avisar.
 *
 * @endpoint POST update_invoices.php · op=update_invoices
 * @param {object} parametros Datos del guardado.
 * @param {string} parametros.tripId Viaje al que pertenecen las etapas.
 * @param {Array} parametros.etapas Las etapas con su `invoice_number`.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el guardado.
 */
export function guardarInvoices({ tripId, etapas }) {
  return post(ENDPOINTS.updateInvoices, "update_invoices", {
    trip_id: tripId,
    invoices: etapas.map((etapa) => ({
      stage_number: etapa.stage_number,
      invoice_number: etapa.invoice_number,
    })),
  })
}

const CAMPOS_CON_FORMATO_PROPIO = ["status", "trip_number", "return_date"]

const fechaApi = (fecha) => (fecha ? format(fecha, "yyyy-MM-dd") : null)

/**
 * Guarda el viaje de un formulario de edición y después sus números de factura.
 *
 * Que fallen las facturas no invalida el viaje: se devuelven para reintentarlas solas.
 *
 * @param {object} parametros Datos del guardado.
 * @param {string} parametros.op Un valor de `OP_GUARDADO`.
 * @param {string} parametros.tripId Viaje a actualizar.
 * @param {object} parametros.datos Los campos del viaje.
 * @param {Array} parametros.etapas Sus etapas.
 * @param {Array} [parametros.eliminadas] Los ids de las etapas a borrar.
 * @param {Function} [parametros.alSubir] Recibe cuánto va de la subida, si lleva archivos.
 * @returns {Promise.<{mensaje: string, invoicesPendientes: (Array|null), sinRed: boolean}>} Qué
 *   contestó la API y, si faltaron, las facturas por guardar y si fue por la conexión.
 * @throws {ApiError} Si no se guardó el viaje.
 */
export async function guardarViajeEditado({ op, tripId, datos, etapas, eliminadas, alSubir }) {
  const escalares = Object.fromEntries(
    Object.entries(datos)
      .filter(([campo]) => !CAMPOS_CON_FORMATO_PROPIO.includes(campo))
      .map(([campo, valor]) => [campo, valor ?? ""]),
  )
  const respuesta = await guardarViajeUpcoming({
    tripId,
    op,
    datosViaje: {
      ...escalares,
      trip_number: datos.trip_number || "",
      return_date: fechaApi(datos.return_date) ?? "",
    },
    etapas,
    eliminadas,
    formatearFecha: fechaApi,
    alSubir,
  })
  const mensaje = respuesta?.message ?? ""

  try {
    await guardarInvoices({ tripId, etapas })
    return { mensaje, invoicesPendientes: null, sinRed: false }
  } catch (fallo) {
    console.warn("No se pudieron guardar las facturas:", fallo)
    const invoicesPendientes = etapas.map(({ stage_number, invoice_number }) => ({ stage_number, invoice_number }))
    return { mensaje, invoicesPendientes, sinRed: esFaltaDeConexion(fallo) }
  }
}
