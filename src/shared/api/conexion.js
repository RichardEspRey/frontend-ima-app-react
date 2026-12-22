import { ApiError, CAUSA_ERROR, esCancelacion } from "./errors"

/**
 * Cuántos fallos seguidos hacen falta para decir que no hay conexión.
 *
 * Con uno solo bastaría un PHP roto —que el navegador reporta igual que una red
 * caída— para anunciar una desconexión que no existe.
 *
 * @readonly
 * @type {number}
 */
export const FALLOS_PARA_AVISAR = 2

let fallosSeguidos = 0
const oyentes = new Set()

/**
 * Indica si las últimas peticiones a la API no llegaron al servidor.
 *
 * @returns {boolean} `true` si se considera que no hay conexión.
 */
export const sinConexion = () => fallosSeguidos >= FALLOS_PARA_AVISAR

/**
 * Avisa cada vez que la conexión se pierde o se recupera.
 *
 * @param {Function} avisar Qué llamar cuando cambia.
 * @returns {Function} Función para dejar de escuchar.
 */
export function escucharConexion(avisar) {
  oyentes.add(avisar)
  return () => oyentes.delete(avisar)
}

const cambiarFallos = (nuevos) => {
  const antes = sinConexion()
  fallosSeguidos = nuevos
  if (sinConexion() !== antes) oyentes.forEach((avisar) => avisar())
}

const archivoDe = (url) => String(url).split("?")[0].split("/").pop()

const conJsonSeguro = (respuesta, endpoint) => {
  const leerTexto = respuesta.text.bind(respuesta)
  respuesta.json = async () => {
    const texto = await leerTexto()
    try {
      return JSON.parse(texto)
    } catch {
      throw new ApiError({
        mensaje: respuesta.ok
          ? "La respuesta del servidor no es válida. Si estabas guardando, revisa si se guardó antes de repetirlo."
          : "El servidor tuvo un problema. Intenta de nuevo más tarde.",
        causa: respuesta.ok ? CAUSA_ERROR.RESPUESTA_INVALIDA : CAUSA_ERROR.HTTP,
        endpoint,
        op: "",
        detalle: `${respuesta.status} ${texto.slice(0, 300)}`,
      })
    }
  }
  return respuesta
}

/**
 * Envuelve `fetch` para que los fallos de la API lleguen como `ApiError`.
 *
 * Cubre las pantallas que todavía llaman a `fetch` sin pasar por `post`: sin esto
 * enseñan «Failed to fetch» o «Unexpected token <». De paso lleva la cuenta de los
 * fallos de red. Lo que va a otros sitios y las cancelaciones pasan intactos.
 *
 * @param {Function} original El `fetch` a envolver.
 * @param {string} apiHost La dirección base de la API.
 * @returns {Function} Un `fetch` equivalente.
 */
export function vigilarFetch(original, apiHost) {
  return async (url, opciones) => {
    if (!apiHost || !String(url ?? "").startsWith(apiHost)) return original(url, opciones)

    let respuesta
    try {
      respuesta = await original(url, opciones)
    } catch (error) {
      if (esCancelacion(error)) throw error
      cambiarFallos(fallosSeguidos + 1)
      throw new ApiError({
        mensaje: "No se pudo conectar con el servidor. Revisa tu conexión.",
        causa: CAUSA_ERROR.RED,
        endpoint: archivoDe(url),
        op: "",
        detalle: error,
      })
    }
    cambiarFallos(0)
    return conJsonSeguro(respuesta, archivoDe(url))
  }
}

/**
 * Instala {@link vigilarFetch} sobre `window.fetch`, una sola vez, al arrancar.
 *
 * @param {string} apiHost La dirección base de la API.
 * @returns {void}
 */
export function instalarVigilancia(apiHost) {
  if (window.fetch.__vigilado) return
  const vigilado = vigilarFetch(window.fetch.bind(window), apiHost)
  vigilado.__vigilado = true
  window.fetch = vigilado
}
