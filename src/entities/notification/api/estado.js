import { ApiError, CAUSA_ERROR, ENDPOINTS, post } from "../../../shared/api"

/**
 * Lo que la persona ya leyó y lo que quitó de la campana, guardado en su cuenta.
 *
 * @endpoint POST avisos_estado.php · op=getEstado
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @returns {Promise.<{leidos: Array.<string>, ocultos: Array.<string>}>} Los identificadores, del más viejo al más nuevo.
 * @throws {ApiError} Si la petición falla o la respuesta no trae las dos listas.
 */
export async function obtenerEstadoDeAvisos(idUsuario) {
  const cuerpo = await post(ENDPOINTS.avisosEstado, "getEstado", { user_id: idUsuario })
  if (!Array.isArray(cuerpo?.leidos) || !Array.isArray(cuerpo?.ocultos)) {
    throw new ApiError({
      mensaje: "La respuesta de la campana llegó incompleta.",
      causa: CAUSA_ERROR.RESPUESTA_INVALIDA,
      endpoint: ENDPOINTS.avisosEstado,
      op: "getEstado",
    })
  }
  return { leidos: cuerpo.leidos.map(String), ocultos: cuerpo.ocultos.map(String) }
}

/**
 * Guarda en la cuenta lo que se leyó, se quitó o se regresó a la campana.
 *
 * @endpoint POST avisos_estado.php · op=read_guardar
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @param {Array.<object>} cambios Cada uno con `id` y `leido` u `oculto` en 0 o 1; hasta 300.
 * @returns {Promise.<object>} La respuesta del servidor.
 * @throws {ApiError} Si la petición falla.
 */
export function guardarEstadoDeAvisos(idUsuario, cambios) {
  return post(ENDPOINTS.avisosEstado, "read_guardar", { user_id: idUsuario, cambios })
}
