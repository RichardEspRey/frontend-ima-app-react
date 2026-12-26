import { ENDPOINTS, postExito, postLista } from "../../../shared/api"
import { TIMEOUT_ENVIO_MS } from "../../../shared/config/env"

/**
 * Todas las reparaciones en ruta, como las entrega la API.
 *
 * @endpoint POST roadside_repairs.php · op=getAll
 * @returns {Promise.<Array>} Los registros.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerReparaciones() {
  return postLista(ENDPOINTS.reparacionesRuta, "getAll")
}

/**
 * Los camiones que se pueden elegir en el formulario.
 *
 * @endpoint POST roadside_repairs.php · op=get_trucks
 * @returns {Promise.<Array>} Los camiones.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerCamiones() {
  return postLista(ENDPOINTS.reparacionesRuta, "get_trucks")
}

/**
 * Los viajes cuyo número coincide con lo escrito.
 *
 * @endpoint POST roadside_repairs.php · op=get_trips
 * @param {string} texto Lo que se escribió.
 * @returns {Promise.<Array>} Los viajes.
 * @throws {ApiError} Si la petición falla.
 */
export function buscarViajes(texto) {
  return postLista(ENDPOINTS.reparacionesRuta, "get_trips", { payload: { search: texto } })
}

/**
 * Guarda una reparación, nueva o existente, con sus documentos.
 *
 * @endpoint POST roadside_repairs.php · op=save
 * @param {object} datos Datos del guardado.
 * @param {object} datos.reparacion Los campos del formulario; lo vacío viaja en blanco.
 * @param {Array.<File>} datos.archivos Los documentos nuevos.
 * @param {string} [datos.claveEnvio] Identifica el alta, para que un reintento no la duplique.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function guardarReparacion({ reparacion, archivos, claveEnvio }) {
  const campos = Object.entries(reparacion).filter(([campo]) => campo !== "documentos")
  return postExito(
    ENDPOINTS.reparacionesRuta,
    "save",
    {
      ...Object.fromEntries(campos.map(([campo, valor]) => [campo, valor ?? ""])),
      clave_envio: claveEnvio,
      ...Object.fromEntries(archivos.map((archivo, i) => [`invoices[${i}]`, archivo])),
    },
    { timeoutMs: TIMEOUT_ENVIO_MS },
  )
}

/**
 * Quita un documento adjunto.
 *
 * @endpoint POST roadside_repairs.php · op=delete_doc
 * @param {object} datos Datos del documento.
 * @param {string} datos.documentoId El documento.
 * @param {string} datos.registroId El registro al que pertenece.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function eliminarDocumento({ documentoId, registroId }) {
  return postExito(ENDPOINTS.reparacionesRuta, "delete_doc", { id_doc: documentoId, id_reparacion: registroId })
}
