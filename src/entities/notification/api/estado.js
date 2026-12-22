import { ApiError, CAUSA_ERROR, ENDPOINTS, post } from "../../../shared/api"

/**
 * Lo que la persona ya leyó y lo que quitó de la campana, guardado en su cuenta.
 *
 * @endpoint POST Notifications.php · op=getEstadoAvisos
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @returns {Promise.<{leidos: Array.<string>, ocultos: Array.<string>}>} Los identificadores, del más viejo al más nuevo.
 * @throws {ApiError} Si la petición falla o la respuesta no trae las dos listas.
 */
export async function obtenerEstadoDeAvisos(idUsuario) {
  const cuerpo = await post(ENDPOINTS.notificaciones, "getEstadoAvisos", { user_id: idUsuario })
  if (!Array.isArray(cuerpo?.leidos) || !Array.isArray(cuerpo?.ocultos)) {
    throw new ApiError({
      mensaje: "La respuesta de la campana llegó incompleta.",
      causa: CAUSA_ERROR.RESPUESTA_INVALIDA,
      endpoint: ENDPOINTS.notificaciones,
      op: "getEstadoAvisos",
    })
  }
  return { leidos: cuerpo.leidos.map(String), ocultos: cuerpo.ocultos.map(String) }
}

/**
 * Guarda en la cuenta lo que se leyó, se quitó o se regresó a la campana.
 *
 * @endpoint POST Notifications.php · op=read_guardar_avisos
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @param {Array.<object>} cambios Cada uno con `id` y `leido` u `oculto` en 0 o 1; hasta 300.
 * @returns {Promise.<object>} La respuesta del servidor.
 * @throws {ApiError} Si la petición falla.
 */
export function guardarEstadoDeAvisos(idUsuario, cambios) {
  return post(ENDPOINTS.notificaciones, "read_guardar_avisos", { user_id: idUsuario, cambios })
}
