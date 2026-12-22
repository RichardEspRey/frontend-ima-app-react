import { ENDPOINTS, post, postExito } from "../../../shared/api"

const CONFIRMACIONES = ["success", "successU"]

/**
 * El resumen de las inspecciones finales, un renglón por viaje.
 *
 * @endpoint POST formularios.php · op=All_CL_Final
 * @returns {Promise.<Array>} Los viajes con sus conteos.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerInspeccionesFinales() {
  const cuerpo = await postExito(ENDPOINTS.formularios, "All_CL_Final")
  return cuerpo.rows || cuerpo.row || cuerpo.data || []
}

/**
 * Los hallazgos de la inspección final de un viaje.
 *
 * @endpoint POST formularios.php · op=collapse_CL_Final
 * @param {string} tripId El viaje.
 * @returns {Promise.<object>} La respuesta, agrupada o en lista según la versión de la API.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerHallazgosFinales(tripId) {
  return postExito(ENDPOINTS.formularios, "collapse_CL_Final", { trip_id: tripId })
}

/**
 * Da por terminada la inspección final de un viaje.
 *
 * @endpoint POST formularios.php · op=U_CL_Final
 * @param {string} tripId El viaje.
 * @returns {Promise.<void>} Termina cuando la API confirma.
 * @throws {Error} Si la API rechaza la operación.
 */
export async function finalizarInspeccion(tripId) {
  const cuerpo = await post(ENDPOINTS.formularios, "U_CL_Final", { trip_id: tripId })
  if (!CONFIRMACIONES.includes(cuerpo?.status)) {
    throw new Error(cuerpo?.message || "No se pudo finalizar la inspección.")
  }
}
