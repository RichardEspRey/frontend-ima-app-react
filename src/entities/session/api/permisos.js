import { ENDPOINTS, esRechazoDeApi, post } from "../../../shared/api"

/**
 * Los permisos de la cuenta con sesión, y si sigue activa.
 *
 * Una respuesta de rechazo también se devuelve: quien la pide decide qué hacer
 * con ella sin perder los permisos que ya tenía.
 *
 * @endpoint POST features.php · op=get_user_features
 * @param {string} usuarioId La cuenta.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si no hubo conexión.
 */
export async function obtenerPermisosDeSesion(usuarioId) {
  try {
    return await post(ENDPOINTS.features, "get_user_features", { user_id: usuarioId, app: "Desktop" })
  } catch (error) {
    if (esRechazoDeApi(error)) return error.detalle
    throw error
  }
}
