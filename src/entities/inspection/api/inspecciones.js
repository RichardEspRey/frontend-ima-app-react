import { ENDPOINTS, postExito, postLista } from "../../../shared/api"
import { TIMEOUT_ENVIO_MS } from "../../../shared/config/env"

/**
 * Todas las inspecciones, como las entrega la API.
 *
 * @endpoint POST inspecciones.php · op=getAll
 * @returns {Promise.<Array>} Los registros.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerInspecciones() {
  return postLista(ENDPOINTS.inspecciones, "getAll")
}

/**
 * Los camiones que se pueden elegir en el formulario.
 *
 * @endpoint POST inspecciones.php · op=get_trucks
 * @returns {Promise.<Array>} Los camiones.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerCamiones() {
  return postLista(ENDPOINTS.inspecciones, "get_trucks")
}

/**
 * Los viajes cuyo número coincide con lo escrito.
 *
 * @endpoint POST inspecciones.php · op=get_trips
 * @param {string} texto Lo que se escribió.
 * @returns {Promise.<Array>} Los viajes.
 * @throws {ApiError} Si la petición falla.
 */
export function buscarViajes(texto) {
  return postLista(ENDPOINTS.inspecciones, "get_trips", { payload: { search: texto } })
}

/**
 * Las descripciones de violación ya usadas, para sugerirlas.
 *
 * @endpoint POST inspecciones.php · op=get_descriptions
 * @returns {Promise.<Array.<string>>} Las descripciones.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerDescripciones() {
  const filas = await postLista(ENDPOINTS.inspecciones, "get_descriptions")
  return filas.map((fila) => fila.descripcion)
}

/**
 * Guarda una inspección, nueva o existente, con sus reportes y sus documentos.
 *
 * @endpoint POST inspecciones.php · op=save
 * @param {object} datos Datos del guardado.
 * @param {object} datos.inspeccion Los campos del formulario; lo vacío viaja en blanco.
 * @param {Array} datos.reportes Las violaciones reportadas.
 * @param {Array.<File>} datos.archivos Los documentos nuevos.
 * @param {string} [datos.claveEnvio] Identifica el alta, para que un reintento no la duplique.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function guardarInspeccion({ inspeccion, reportes, archivos, claveEnvio }) {
  const campos = Object.entries(inspeccion).filter(([campo]) => !["trip_number_search", "documentos"].includes(campo))
  return postExito(
    ENDPOINTS.inspecciones,
    "save",
    {
      ...Object.fromEntries(campos.map(([campo, valor]) => [campo, valor ?? ""])),
      reportes,
      clave_envio: claveEnvio,
      ...Object.fromEntries(archivos.map((archivo, i) => [`invoices[${i}]`, archivo])),
    },
    { timeoutMs: TIMEOUT_ENVIO_MS },
  )
}

/**
 * Quita un documento adjunto.
 *
 * @endpoint POST inspecciones.php · op=delete_doc
 * @param {object} datos Datos del documento.
 * @param {string} datos.documentoId El documento.
 * @param {string} datos.registroId El registro al que pertenece.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function eliminarDocumento({ documentoId, registroId }) {
  return postExito(ENDPOINTS.inspecciones, "delete_doc", { id_doc: documentoId, id_inspeccion: registroId })
}
