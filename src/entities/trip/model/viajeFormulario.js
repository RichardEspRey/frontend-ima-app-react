import { parseISO } from "date-fns"
import { etapasDesdeApi } from "./edicion"
import { initialBorderCrossingDocs, NORMAL_TRIP_DOCS_BY_COUNTRY } from "./formulario"

/**
 * Los tipos de documento que admite una etapa según su tipo y el país.
 *
 * @param {string} tipoEtapa `borderCrossing` o `normalTrip`.
 * @param {string} pais País del viaje.
 * @returns {object} La plantilla de documentos, vacía si el tipo no la define.
 */
export function plantillaDocumentos(tipoEtapa, pais) {
  if (tipoEtapa === "borderCrossing") return { ...initialBorderCrossingDocs }
  if (tipoEtapa === "normalTrip") return { ...(NORMAL_TRIP_DOCS_BY_COUNTRY[pais] || {}) }
  return {}
}

/**
 * Convierte la respuesta de `getById` al estado de los formularios de edición.
 *
 * La usan las pantallas al abrir y la revisión de choques al guardar: tienen que leer
 * igual, o un viaje sin tocar parecería cambiado.
 *
 * @param {object} respuesta La respuesta de la API.
 * @param {object} respuesta.trip Los datos del viaje.
 * @param {Array} [respuesta.etapas] Sus etapas.
 * @param {object} [opciones] Ajustes.
 * @param {boolean} [opciones.conTransnacional=false] Si la pantalla edita el enlace transnacional.
 * @returns {{datos: object, etapas: Array}} El viaje y sus etapas.
 */
export function viajeAFormulario({ trip, etapas }, { conTransnacional = false } = {}) {
  return {
    datos: {
      trip_number: trip.trip_number || "",
      driver_id: trip.driver_id || "",
      driver_id_second: trip.driver_id_second || "",
      driver_nombre: trip.driver_nombre || "",
      driver_second_nombre: trip.driver_second_nombre || "",
      truck_id: trip.truck_id || "",
      truck_unidad: trip.truck_unidad || "",
      caja_id: trip.caja_id || "",
      caja_no_caja: trip.caja_no_caja || "",
      caja_externa_id: trip.caja_externa_id || "",
      caja_externa_no_caja: trip.caja_externa_no_caja || "",
      return_date: trip.return_date ? parseISO(trip.return_date) : null,
      status: trip.status || "In Transit",
      country_code: trip.country_code || "",
      ...(conTransnacional
        ? {
            is_transnational: trip.is_transnational || "0",
            transnational_number: trip.transnational_number || "",
            movement_number: trip.movement_number || "",
          }
        : {}),
    },
    etapas: etapasDesdeApi(etapas, { plantillaDocumentos, parsearFecha: parseISO, pais: trip.country_code }),
  }
}
