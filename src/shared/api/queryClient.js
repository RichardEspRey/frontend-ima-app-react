import { QueryCache, QueryClient } from "@tanstack/react-query"
import { ApiError } from "./errors"

/**
 * Decide si TanStack Query debe reintentar una consulta fallida.
 *
 * Solo se reintenta lo que puede arreglarse solo —red caída, tiempo agotado—.
 * Un error de negocio ("ese empleado ya existe") daría el mismo resultado tres
 * veces y solo retrasaría el mensaje.
 *
 * @param {number} intentosPrevios Cuántas veces ya se reintentó.
 * @param {*} error El error que lanzó la consulta.
 * @returns {boolean} `true` si debe reintentarse.
 */
export function debeReintentar(intentosPrevios, error) {
  if (intentosPrevios >= 2) return false
  return error instanceof ApiError ? error.esReintentable : false
}

/**
 * Bajo test, la caché se recolecta de inmediato y no se reintenta nada.
 *
 * El smoke test monta las 61 rutas en la misma sesión; sin esto, la caché de una
 * ruta sobrevive a la siguiente y los tests dependen del orden en que corren.
 * Los reintentos tampoco aportan nada cuando `fetch` está simulado.
 *
 * @type {boolean}
 */
const EN_PRUEBAS = import.meta.env?.MODE === "test"

/**
 * Crea el cliente de TanStack Query con la configuración del proyecto.
 *
 * Se crea con una función y no como constante de módulo para que cada test
 * pueda tener el suyo: una caché compartida entre tests los vuelve dependientes
 * del orden en que corren.
 *
 * Una consulta puede pedir que su fallo **no** se anuncie declarando
 * `meta: { silencioso: true }`. Es para los sondeos de fondo: uno que se repite
 * cada 15 segundos y falla llenaría la pantalla de avisos por algo que la
 * persona no pidió y que se arregla solo en cuanto vuelva la red. El fallo se
 * sigue registrando en la consola.
 *
 * `networkMode: always` porque, por omisión, TanStack Query deja en pausa las consultas
 * cuando el equipo dice no tener red, y entonces nunca se llegaría a usar la copia
 * guardada de `conexion.js`.
 *
 * @param {object} [opciones] Ajustes del cliente.
 * @param {Function} [opciones.alFallar] Qué hacer cuando una consulta falla y
 *   nadie más lo atrapó. Se inyecta para no acoplar la capa de API a la de UI, y
 *   para que las pruebas puedan comprobar que se llama.
 * @returns {object} Cliente de TanStack Query listo para el provider.
 */
export function crearQueryClient({ alFallar } = {}) {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, consulta) => {
        if (error instanceof ApiError && error.fueCancelada) return
        console.error("Consulta fallida:", error)
        if (consulta?.meta?.silencioso) return
        alFallar?.(error)
      },
    }),
    defaultOptions: {
      queries: {
        networkMode: "always",
        staleTime: EN_PRUEBAS ? 0 : 5 * 60 * 1000,
        gcTime: EN_PRUEBAS ? 0 : 10 * 60 * 1000,
        retry: EN_PRUEBAS ? false : debeReintentar,
        retryDelay: (intento) => Math.min(1000 * 2 ** intento, 8000),
        refetchOnWindowFocus: false,
        placeholderData: (anterior) => anterior,
      },
      mutations: {
        networkMode: "always",
        retry: false,
      },
    },
  })
}

/**
 * Tiempo que un catálogo se considera fresco. Conductores, camiones, cajas y
 * almacenes cambian de vez en cuando, no dentro de una sesión de trabajo: no
 * tiene sentido volver a pedirlos en cada pantalla que los use.
 *
 * @type {number}
 */
export const FRESCURA_CATALOGO_MS = 30 * 60 * 1000

/**
 * Ajustes para la consulta que llena un formulario de edición.
 *
 * Siempre se pide al abrir y no se repite sola mientras se edita. Con la caché normal
 * el formulario podía abrirse con una copia de hace minutos —y guardar encima de lo
 * que otra persona acababa de cambiar— o recargarse al volver la conexión y perder lo
 * escrito.
 *
 * @readonly
 * @type {object}
 */
export const CONSULTA_DE_EDITOR = Object.freeze({
  gcTime: 0,
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
})
