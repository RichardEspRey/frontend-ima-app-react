import { ENDPOINTS, post } from "../../../shared/api"
import { MENSAJE_CUENTA_DADA_DE_BAJA } from "../../user"

/**
 * Comprueba unas credenciales contra el servidor.
 *
 * La API responde `{status:'error'}` tanto si el usuario no existe como si la
 * contraseña está mal, y con el mismo mensaje. Es lo correcto: distinguirlos le
 * diría a quien prueba credenciales cuáles usuarios existen.
 *
 * Una cuenta dada de baja (SQL 029) sí recibe su propio mensaje, porque solo
 * llega ahí con la contraseña correcta. El `Auth.php` nuevo la rechaza con
 * `code=cuenta_dada_de_baja`; con el anterior entra con `active = 0` y se
 * rechaza aquí.
 *
 * @endpoint POST Auth.php · op=new_login
 * @param {object} credenciales Lo que se escribió.
 * @param {string} credenciales.usuario Usuario o correo.
 * @param {string} credenciales.contrasena Contraseña.
 * @param {AbortSignal} [credenciales.signal] Señal de cancelación.
 * @returns {Promise.<object>} Los datos de la persona que entró.
 * @throws {ApiError} Si las credenciales no son válidas o falla la red.
 */
export async function iniciarSesion({ usuario, contrasena, signal }) {
  const cuerpo = await post(
    ENDPOINTS.auth,
    "new_login",
    { usermail: usuario, password: contrasena },
    { signal },
  )

  if (!cuerpo?.user) throw new Error("El servidor no devolvió los datos del usuario.")
  if (cuerpo.user.active !== null && cuerpo.user.active !== undefined && Number(cuerpo.user.active) === 0) {
    throw new Error(MENSAJE_CUENTA_DADA_DE_BAJA)
  }
  return cuerpo.user
}
