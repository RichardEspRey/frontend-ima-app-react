import { format } from "date-fns"

import { ENDPOINTS, postExito } from "../../../shared/api"
import { TIMEOUT_ENVIO_MS } from "../../../shared/config/env"

const SIN_VALOR = "null"

const fechaApi = (fecha) => (fecha ? format(fecha, "yyyy-MM-dd") : null)

const conNombre = ({ file, fileName }) =>
  fileName && fileName !== file.name ? new File([file], fileName, { type: file.type }) : file

/**
 * Las etapas de un viaje nuevo, sin los archivos, como las espera el alta.
 *
 * @param {Array} etapas Las etapas del formulario.
 * @returns {Array} Las etapas listas para serializar.
 */
export function etapasParaAlta(etapas) {
  return etapas.map((etapa) => ({
    ...etapa,
    loading_date: fechaApi(etapa.loading_date),
    delivery_date: fechaApi(etapa.delivery_date),
    time_of_delivery: etapa.time_of_delivery || "",
    date_of_departure: fechaApi(etapa.date_of_departure),
    estatus: "Up Coming",
    documentos: Object.fromEntries(
      Object.entries(etapa.documentos).map(([tipo, doc]) => [
        tipo,
        doc ? { fileName: doc.fileName || "", vencimiento: doc.vencimiento || null } : null,
      ]),
    ),
    stops_in_transit: (etapa.stops_in_transit || []).map((parada) => ({
      ...parada,
      bl_firmado_doc: parada.bl_firmado_doc ? { fileName: parada.bl_firmado_doc.fileName || "" } : null,
    })),
  }))
}

/**
 * Los archivos de un viaje nuevo, con el nombre de campo que espera el alta.
 *
 * @param {Array} etapas Las etapas del formulario.
 * @returns {Object.<string, File>} De nombre de campo a archivo.
 */
export function archivosParaAlta(etapas) {
  const campos = {}
  etapas.forEach((etapa, i) => {
    for (const [tipo, doc] of Object.entries(etapa.documentos)) {
      if (doc?.file instanceof File) campos[`etapa_${i}_${tipo}_file`] = conNombre(doc)
    }
    ;(etapa.stops_in_transit || []).forEach((parada, j) => {
      const doc = parada.bl_firmado_doc
      if (doc?.file instanceof File) campos[`etapa_${i}_stop_${j}_bl_firmado_file`] = conNombre(doc)
    })
  })
  return campos
}

/**
 * Da de alta un viaje con sus etapas y documentos.
 *
 * Lo que no se eligió viaja como el texto `null`, igual que lo ha mandado siempre
 * esta pantalla: el alta de PHP lo interpreta y omitir el campo no es lo mismo.
 *
 * @endpoint POST new_tripsv2.php · op=Alta
 * @param {object} viaje Datos del alta.
 * @param {string} [viaje.equipoId] Equipo que lleva el viaje.
 * @param {object} viaje.datos Número, conductores, camión y cajas elegidos.
 * @param {boolean} viaje.cajaExterna Si la caja elegida es externa.
 * @param {string} viaje.pais País base.
 * @param {(string|number)} viaje.anio Año del viaje.
 * @param {boolean} viaje.transnacional Si es transnacional.
 * @param {boolean} viaje.continuacion Si continúa un cruce que ya existe.
 * @param {string} [viaje.cruce] Número transnacional que continúa.
 * @param {(string|number)} [viaje.movimiento] Movimiento dentro del cruce.
 * @param {string} [viaje.origenId] Origen del viaje.
 * @param {Array} viaje.etapas Las etapas del formulario.
 * @param {string} [viaje.claveEnvio] La clave del formulario, para que un reintento no duplique el viaje.
 * @param {object} [opciones] Ajustes del envío.
 * @param {Function} [opciones.alSubir] Recibe cuánto va de la subida, si lleva archivos.
 * @returns {Promise.<object>} La respuesta de la API, con `ya_existia` si el viaje ya estaba guardado.
 * @throws {ApiError} Si la API rechaza el alta.
 */
export function crearViaje({
  equipoId, datos, cajaExterna, pais, anio, transnacional, continuacion, cruce, movimiento, origenId, etapas,
  claveEnvio,
}, { alSubir } = {}) {
  const sigueCruce = transnacional && continuacion
  return postExito(
    ENDPOINTS.nuevosViajesV2,
    "Alta",
    {
      clave_envio: claveEnvio,
      team_id: equipoId || "",
      trip_number: datos.trip_number,
      driver_id: datos.driver_id || SIN_VALOR,
      driver_id_second: datos.driver_id_second || SIN_VALOR,
      truck_id: datos.truck_id || SIN_VALOR,
      caja_id: (!cajaExterna && datos.caja_id) || SIN_VALOR,
      caja_externa_id: (cajaExterna && datos.caja_externa_id) || SIN_VALOR,
      country_code: pais,
      trip_year: String(anio).slice(-2),
      is_transnational: transnacional ? 1 : 0,
      transnational_number: sigueCruce ? cruce : "",
      movement_number: sigueCruce ? movimiento : transnacional ? 1 : "",
      origen_id: origenId || "",
      etapas: etapasParaAlta(etapas),
      ...archivosParaAlta(etapas),
    },
    { timeoutMs: TIMEOUT_ENVIO_MS, alSubir },
  )
}

/**
 * Genera el invoice de una etapa.
 *
 * @endpoint POST new_tripsv2.php · op=save_stage_invoice
 * @param {object} invoice Los campos del invoice.
 * @returns {Promise.<object>} La respuesta, con `pdf_url`.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function generarInvoiceDeEtapa(invoice) {
  return postExito(ENDPOINTS.nuevosViajesV2, "save_stage_invoice", invoice, { timeoutMs: TIMEOUT_ENVIO_MS })
}
