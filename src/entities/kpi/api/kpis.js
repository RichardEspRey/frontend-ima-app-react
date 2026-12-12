import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ENDPOINTS, post } from "../../../shared/api"

/**
 * Raíz de las llaves de caché de KPIs.
 *
 * @type {Array.<string>}
 */
export const LLAVE_KPIS = ["kpis"]

/**
 * Los KPIs asignados a quien pide, con sus últimos 12 meses.
 *
 * @endpoint POST kpis.php · op=mios
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Los KPIs con `serie`, `meta`, `sentido`, `unidad`, `base_fecha` y `sin_fecha`.
 * @throws {ApiError} Si la petición falla.
 */
export async function obtenerMisKpis(opciones = {}) {
  return (await post(ENDPOINTS.kpis, "mios", {}, opciones)).kpis ?? []
}

/**
 * Todos los KPIs activos con sus últimos 12 meses.
 *
 * @endpoint POST kpis.php · op=catalogo
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<Array>} Los KPIs.
 * @throws {ApiError} Si falta `kpis_gestor` y `kpis_metas`.
 */
export async function obtenerCatalogoKpis(opciones = {}) {
  return (await post(ENDPOINTS.kpis, "catalogo", {}, opciones)).kpis ?? []
}

/**
 * Quién ve cada KPI y las personas que se pueden asignar (todas menos Drivers).
 *
 * @endpoint POST kpis.php · op=suscriptores
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<{suscripciones: Array.<{kpi: string, user_id: number}>, personas: Array}>} Las listas.
 * @throws {ApiError} Si falta `kpis_gestor`.
 */
export async function obtenerSuscriptoresKpis(opciones = {}) {
  const respuesta = await post(ENDPOINTS.kpis, "suscriptores", {}, opciones)
  return { suscripciones: respuesta.suscripciones ?? [], personas: respuesta.personas ?? [] }
}

/**
 * Le asigna o le quita un KPI a una persona.
 *
 * @endpoint POST kpis.php · op=suscribir | desuscribir
 * @param {object} datos Lo que se cambia.
 * @param {string} datos.kpi La clave del KPI.
 * @param {number} datos.userId La persona.
 * @param {boolean} datos.dentro `true` para asignar, `false` para quitar.
 * @returns {Promise.<object>} La respuesta.
 * @throws {ApiError} Si falta `kpis_gestor`.
 */
export function asignarKpi({ kpi, userId, dentro }) {
  return post(ENDPOINTS.kpis, dentro ? "suscribir" : "desuscribir", { kpi, user_id: userId })
}

/**
 * Cambia la meta y la fecha base de un KPI.
 *
 * @endpoint POST kpis.php · op=guardar_meta
 * @param {object} datos Lo que se guarda.
 * @param {string} datos.kpi La clave del KPI.
 * @param {?number} datos.meta La meta; `null` la quita.
 * @param {string} [datos.baseFecha] `"regreso"` o `"salida"`; se omite en un KPI sin fecha base.
 * @returns {Promise.<object>} La respuesta.
 * @throws {ApiError} Si falta `kpis_metas` o la meta no es válida.
 */
export function guardarMetaKpi({ kpi, meta, baseFecha }) {
  const campos = { kpi, meta: meta ?? "" }
  if (baseFecha) campos.base_fecha = baseFecha
  return post(ENDPOINTS.kpis, "guardar_meta", campos)
}

/**
 * Los KPIs asignados a quien pide.
 *
 * @returns {object} El resultado de `useQuery`.
 */
export function useMisKpis() {
  return useQuery({
    queryKey: [...LLAVE_KPIS, "mios"],
    queryFn: ({ signal }) => obtenerMisKpis({ signal }),
  })
}

/**
 * Todos los KPIs activos.
 *
 * @param {boolean} [habilitada] Si se pide.
 * @returns {object} El resultado de `useQuery`.
 */
export function useCatalogoKpis(habilitada = true) {
  return useQuery({
    queryKey: [...LLAVE_KPIS, "catalogo"],
    queryFn: ({ signal }) => obtenerCatalogoKpis({ signal }),
    enabled: Boolean(habilitada),
  })
}

/**
 * Quién ve cada KPI.
 *
 * @param {boolean} [habilitada] Si se pide.
 * @returns {object} El resultado de `useQuery`.
 */
export function useSuscriptoresKpis(habilitada = true) {
  return useQuery({
    queryKey: [...LLAVE_KPIS, "suscriptores"],
    queryFn: ({ signal }) => obtenerSuscriptoresKpis({ signal }),
    enabled: Boolean(habilitada),
  })
}

/**
 * Asigna o quita un KPI; al terminar refresca las listas y los KPIs de Inicio.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useAsignarKpi() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: asignarKpi,
    onSettled: () => cliente.invalidateQueries({ queryKey: LLAVE_KPIS }),
  })
}

/**
 * Guarda la meta de un KPI y refresca todo lo de KPIs.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useGuardarMetaKpi() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: guardarMetaKpi,
    onSettled: () => cliente.invalidateQueries({ queryKey: LLAVE_KPIS }),
  })
}
