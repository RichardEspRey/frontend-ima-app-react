import { ENDPOINTS, esCancelacion, esFaltaDeConexion, post } from "../../../shared/api"
import { sondear } from "../../../shared/lib/sondeo"
import { useAuthStore } from "../../session"
import { PESTANAS_VIAJES } from "../model/pestanas"
import { FILTROS_VACIOS, useViajesFiltrosStore } from "../model/useViajesFiltrosStore"
import { camposDeLista } from "./viajes"

const PRIMERA_VEZ_MS = 15 * 1000
const REVISAR_MS = 5 * 60 * 1000
const VIGENCIA_MS = 30 * 60 * 1000
const PAGINAS_MAXIMAS = 8

/** En ruta, despacho y próximos, en el orden en que conviene tenerlos si la conexión se corta a media descarga. */
const PESTANAS_ACTIVAS = [2, 1, 0].map((id) => PESTANAS_VIAJES.find((pestana) => pestana.id === id))

const LISTAS_DEL_FORMULARIO = [
  [ENDPOINTS.drivers, "getDriversActivosComplete"],
  [ENDPOINTS.trucks, "getTrucksActivos"],
  [ENDPOINTS.trucks, "getTrucksActivosComplete"],
  [ENDPOINTS.cajas, "getCajasActivas"],
  [ENDPOINTS.cajas, "getCajasActivasComplete"],
  [ENDPOINTS.cajaExterna, "getCajasExternasActivas"],
  [ENDPOINTS.companies, "getCompanies"],
  [ENDPOINTS.warehouses, "getWarehouses"],
  [ENDPOINTS.nuevosViajesV2, "get_origenes"],
]

/**
 * Lee los viajes activos y las listas del formulario, para poder editarlos durante un corte.
 *
 * No devuelve los datos: basta con pedirlos, porque la vigilancia de `shared/api` guarda copia
 * de cada lectura. Va de una en una para no cargar el servidor y pide sin aceptar copias, para
 * no confundir una copia vieja con una descarga.
 *
 * @param {object} parametros Datos de la descarga.
 * @param {object} parametros.usuario Quién tiene la sesión.
 * @param {object} [parametros.permisos] Sus permisos: solo se bajan las pestañas que puede ver.
 * @param {number} parametros.porPagina El tamaño de página de su lista, para que la copia sea la misma.
 * @param {AbortSignal} parametros.signal Detiene la descarga al cerrar sesión.
 * @param {Function} [parametros.leer] Cómo leer; se cambia en las pruebas.
 * @returns {Promise.<number>} Cuántos viajes se pidieron.
 * @throws {ApiError} Si no hay conexión o se canceló. Un viaje suelto que falle se salta.
 */
export async function descargarViajesActivos({ usuario, permisos, porPagina, signal, leer = post }) {
  const pestanas = PESTANAS_ACTIVAS.filter(({ permiso }) => permisos?.[permiso] === true)
  if (pestanas.length === 0) return 0

  const intentar = async (endpoint, op, campos) => {
    signal.throwIfAborted()
    try {
      return await leer(endpoint, op, campos, { signal, sinCopia: true })
    } catch (error) {
      if (signal.aborted || esCancelacion(error) || esFaltaDeConexion(error)) throw error
      return null
    }
  }

  const ids = new Set()
  for (const { id: pestana } of pestanas) {
    for (let pagina = 0; pagina < PAGINAS_MAXIMAS; pagina += 1) {
      const lista = await intentar(
        ENDPOINTS.nuevosViajesV2,
        "getPaginated",
        camposDeLista({ pestana, pagina, porPagina, filtros: FILTROS_VACIOS, usuario }),
      )
      const viajes = lista?.trips ?? []
      viajes.forEach((viaje) => ids.add(String(viaje.trip_id)))
      if (viajes.length === 0 || (pagina + 1) * porPagina >= Number(lista.total ?? 0)) break
    }
  }
  if (ids.size === 0) return 0

  for (const [endpoint, op] of LISTAS_DEL_FORMULARIO) await intentar(endpoint, op, {})
  for (const tripId of ids) await intentar(ENDPOINTS.nuevosViajes, "getById", { trip_id: tripId })
  return ids.size
}

/**
 * Mantiene descargados los viajes activos mientras haya sesión.
 *
 * Empieza a los 15 segundos, para no competir con el arranque, y repite cada 30 minutos. Si no
 * hubo conexión lo intenta de nuevo a los 5.
 *
 * @returns {Function} Cómo detenerlo.
 */
export function mantenerViajesSinConexion() {
  const control = new AbortController()
  let ultima = 0
  let detener = () => {}

  const descargar = async () => {
    if (Date.now() - ultima < VIGENCIA_MS) return
    const { user: usuario, userPermissions: permisos } = useAuthStore.getState()
    if (!usuario?.id) return
    try {
      await descargarViajesActivos({
        usuario,
        permisos,
        signal: control.signal,
        porPagina: useViajesFiltrosStore.getState().rowsPerPage,
      })
      ultima = Date.now()
    } catch (error) {
      if (!control.signal.aborted) console.warn("No se completó la descarga de viajes para usarlos sin conexión:", error)
    }
  }

  const reloj = setTimeout(() => {
    detener = sondear(descargar, { visibleMs: REVISAR_MS })
  }, PRIMERA_VEZ_MS)

  return () => {
    clearTimeout(reloj)
    detener()
    control.abort()
  }
}
