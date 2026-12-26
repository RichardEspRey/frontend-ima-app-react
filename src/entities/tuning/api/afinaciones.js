import { ENDPOINTS, postExito, postLista } from "../../../shared/api"

/**
 * El estado de afinación de cada camión.
 *
 * @endpoint POST afinaciones.php · op=get_maintenance_status
 * @returns {Promise.<Array>} Un renglón por camión.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerAfinaciones() {
  return postLista(ENDPOINTS.afinaciones, "get_maintenance_status")
}

/**
 * Las afinaciones ya registradas.
 *
 * @endpoint POST afinaciones.php · op=get_history
 * @returns {Promise.<Array>} Los registros.
 * @throws {ApiError} Si la petición falla.
 */
export function obtenerHistorial() {
  return postLista(ENDPOINTS.afinaciones, "get_history")
}

/**
 * Registra una afinación y reinicia el contador de millas del camión.
 *
 * @endpoint POST afinaciones.php · op=reset_counter
 * @param {object} datos Datos del registro.
 * @param {string} datos.truckId El camión.
 * @param {number} datos.millasAcumuladas Millas al momento de la afinación.
 * @param {number} datos.porcentajeAceite Porcentaje de vida del aceite.
 * @param {string} [datos.claveEnvio] Identifica el alta, para que un reintento no la duplique.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function registrarAfinacion({ truckId, millasAcumuladas, porcentajeAceite, claveEnvio }) {
  return postExito(ENDPOINTS.afinaciones, "reset_counter", {
    truck_id: truckId,
    millas_acumuladas: millasAcumuladas ?? "",
    porcentaje_aceite: porcentajeAceite,
    clave_envio: claveEnvio,
  })
}

/**
 * Corrige a mano las millas acumuladas de un camión.
 *
 * @endpoint POST afinaciones.php · op=update_manual_mileage
 * @param {object} datos Datos de la corrección.
 * @param {string} datos.truckId El camión.
 * @param {number} datos.millas El total correcto.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function corregirMillas({ truckId, millas }) {
  return postExito(ENDPOINTS.afinaciones, "update_manual_mileage", { truck_id: truckId, nuevo_total: millas })
}

/**
 * Cambia cada cuántas millas toca afinar un camión.
 *
 * @endpoint POST afinaciones.php · op=update_limit
 * @param {object} datos Datos del cambio.
 * @param {string} datos.truckId El camión.
 * @param {number} datos.limite El límite nuevo.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function actualizarLimite({ truckId, limite }) {
  return postExito(ENDPOINTS.afinaciones, "update_limit", { truck_id: truckId, nuevo_limite: limite })
}

/**
 * Corrige una lectura de odómetro mal capturada en una carga de diesel.
 *
 * @endpoint POST afinaciones.php · op=correct_odometer
 * @param {object} datos Datos de la corrección.
 * @param {string} datos.dieselId La carga de diesel.
 * @param {number} datos.odometro La lectura correcta.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function corregirOdometro({ dieselId, odometro }) {
  return postExito(ENDPOINTS.afinaciones, "correct_odometer", { diesel_id: dieselId, nuevo_odometro: odometro })
}
