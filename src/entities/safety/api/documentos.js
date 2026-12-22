import { ENDPOINTS, postExito } from "../../../shared/api"

/**
 * Sube un documento de cumplimiento de un viaje, o reemplaza el que había.
 *
 * @endpoint POST safety.php · op=upload_doc
 * @param {object} datos Datos del documento.
 * @param {string} datos.tripId El viaje.
 * @param {string} datos.tipo Tipo de documento.
 * @param {File} datos.archivo El archivo.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el archivo.
 */
export function subirDocumentoSafety({ tripId, tipo, archivo }) {
  return postExito(ENDPOINTS.safety, "upload_doc", { trip_id: tripId, doc_type: tipo, file: archivo })
}

/**
 * Quita un documento de cumplimiento de un viaje.
 *
 * @endpoint POST safety.php · op=delete_doc
 * @param {object} datos Datos del documento.
 * @param {string} datos.tripId El viaje.
 * @param {string} datos.tipo Tipo de documento.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function eliminarDocumentoSafety({ tripId, tipo }) {
  return postExito(ENDPOINTS.safety, "delete_doc", { trip_id: tripId, doc_type: tipo })
}
