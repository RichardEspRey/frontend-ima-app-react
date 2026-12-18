import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ENDPOINTS, post, postLista } from "../../../shared/api"
import { normalizarUsuarios } from "../model/usuario"

/**
 * Llave de caché de la lista de usuarios.
 *
 * @type {Array.<string>}
 */
export const LLAVE_USUARIOS = ["usuarios"]

/**
 * Trae todos los usuarios del sistema, sin sus contraseñas.
 *
 * El endpoint las devuelve en claro; el esquema no las incluye, así que no
 * llegan al estado de la aplicación. Ver `entities/user/model/usuario.js`.
 *
 * @endpoint POST features.php · op=get_users
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Usuarios normalizados, con su rol canónico.
 * @throws {ApiError} Si la API falla.
 */
export async function obtenerUsuarios(opciones = {}) {
  const filas = await postLista(ENDPOINTS.features, "get_users", {
    campo: "users",
    signal: opciones.signal,
  })
  const { usuarios, descartados } = normalizarUsuarios(filas)
  if (descartados > 0) {
    console.warn(`features.php#get_users devolvió ${descartados} registro(s) inválidos; se omitieron.`)
  }
  return usuarios
}

/**
 * Da de alta un usuario.
 *
 * @endpoint POST features.php · op=create_user
 * @param {object} datos Nombre, usuario, contraseña, tipo y conductor asociado.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function crearUsuario(datos) {
  return post(ENDPOINTS.features, "create_user", {
    name: datos.name,
    user: datos.user,
    pass: datos.pass,
    type: datos.type,
    driver_id: datos.type === "Driver" ? datos.driver_id : "",
  })
}

/**
 * Actualiza un usuario.
 *
 * `pass` solo viaja si trae algo: vacío significa "no cambiar la contraseña", y
 * el backend no toca el campo si no lo recibe.
 *
 * @endpoint POST features.php · op=update_user
 * @param {object} parametros Datos de la edición.
 * @param {string} parametros.userId Identificador del usuario.
 * @param {object} parametros.datos Campos a guardar.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la operación.
 */
export function actualizarUsuario({ userId, datos }) {
  return post(ENDPOINTS.features, "update_user", {
    user_id: userId,
    name: datos.name,
    user: datos.user,
    type: datos.type,
    active: datos.active,
    driver_id: datos.type === "Driver" ? datos.driver_id : "",
    ...(datos.pass ? { pass: datos.pass } : {}),
    ...(datos.type === "Driver"
      ? {}
      : { correo: String(datos.correo ?? "").trim(), fecha_ingreso: datos.fecha_ingreso ?? "" }),
  })
}

/**
 * Llave de caché de los datos de la cuenta de quien tiene la sesión.
 *
 * @type {Array.<string>}
 */
export const LLAVE_MI_PERFIL = ["usuarios", "mi-perfil"]

/**
 * Los datos de la cuenta de quien tiene la sesión, para Mi perfil: nombre, usuario,
 * tipo, correo de la empresa, fecha de entrada y contraseña.
 *
 * La contraseña llega en claro porque así se guarda (`get_users` ya la devuelve de
 * todos); solo se muestra cuando la persona pica el ojo. Quién pide sale del
 * `_usuario` que `shared/api` agrega a cada petición.
 *
 * @endpoint POST features.php · op=mi_perfil
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<object>} `{id, name, user, pass, type, correo, fecha_ingreso}`.
 * @throws {ApiError} Si la API falla o no reconoce la operación.
 */
export async function obtenerMiPerfil(opciones = {}) {
  const respuesta = await post(ENDPOINTS.features, "mi_perfil", {}, { signal: opciones.signal })
  return respuesta?.perfil ?? {}
}

/**
 * Datos de la cuenta de quien tiene la sesión, cacheados. No reintenta: si el servidor
 * todavía no tiene `mi_perfil`, Mi perfil muestra lo que trae la sesión.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function useMiPerfil() {
  return useQuery({
    queryKey: LLAVE_MI_PERFIL,
    queryFn: ({ signal }) => obtenerMiPerfil({ signal }),
    retry: false,
  })
}

/**
 * Lista de usuarios, cacheada.
 *
 * @returns {object} El resultado de `useQuery`: `{data, isLoading, isError, error}`.
 */
export function useUsuarios() {
  return useQuery({
    queryKey: LLAVE_USUARIOS,
    queryFn: ({ signal }) => obtenerUsuarios({ signal }),
  })
}

/**
 * Crea un usuario y refresca la lista.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useCrearUsuario() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: crearUsuario,
    onSuccess: () => cliente.invalidateQueries({ queryKey: LLAVE_USUARIOS }),
  })
}

/**
 * Actualiza un usuario y refresca la lista.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useActualizarUsuario() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: actualizarUsuario,
    onSuccess: () => cliente.invalidateQueries({ queryKey: LLAVE_USUARIOS }),
  })
}

/**
 * Da de baja a quien ya no trabaja en IMA.
 *
 * No borra la cuenta: queda inactiva con fecha, quién y motivo, y el servidor
 * aplica las reglas de `motivoParaNoDarDeBaja`. Quién la da de baja sale del
 * `_usuario` que `shared/api` agrega a cada petición.
 *
 * @endpoint POST features.php · op=dar_de_baja
 * @param {object} parametros Datos de la baja.
 * @param {string} parametros.userId Usuario a dar de baja.
 * @param {string} parametros.motivo Por qué.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza la baja.
 */
export function darDeBaja({ userId, motivo }) {
  return post(ENDPOINTS.features, "dar_de_baja", { user_id: userId, motivo: String(motivo ?? "").trim() })
}

/**
 * Reactiva una cuenta dada de baja; conserva sus permisos.
 *
 * @endpoint POST features.php · op=reactivar_usuario
 * @param {string} userId Usuario a reactivar.
 * @returns {Promise.<object>} La respuesta de la API.
 * @throws {ApiError} Si la API rechaza el cambio.
 */
export function reactivarUsuario(userId) {
  return post(ENDPOINTS.features, "reactivar_usuario", { user_id: userId })
}

/**
 * Da de baja y refresca la lista.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useDarDeBaja() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: darDeBaja,
    onSuccess: () => cliente.invalidateQueries({ queryKey: LLAVE_USUARIOS }),
  })
}

/**
 * Reactiva y refresca la lista.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useReactivarUsuario() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: reactivarUsuario,
    onSuccess: () => cliente.invalidateQueries({ queryKey: LLAVE_USUARIOS }),
  })
}
