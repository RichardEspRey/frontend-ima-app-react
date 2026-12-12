import { useQuery } from "@tanstack/react-query"
import { ENDPOINTS, post } from "../../../shared/api"
import { normalizarReporteTotal } from "../model/reporteTotal"

/**
 * El estado de resultados de un rango de fechas: ventas, gastos de operación y de administración.
 *
 * @endpoint POST reporte_total.php · op=reporte_total
 * @param {{desde: string, hasta: string}} rango Fechas `YYYY-MM-DD`, ambas incluidas.
 * @param {object} [opciones] Ajustes de la petición.
 * @param {AbortSignal} [opciones.signal] Señal de cancelación.
 * @returns {Promise.<object>} Salida de `normalizarReporteTotal`.
 * @throws {ApiError} Si la API falla.
 */
export async function obtenerReporteTotal({ desde, hasta }, opciones = {}) {
  const respuesta = await post(ENDPOINTS.reporteTotal, "reporte_total", { desde, hasta }, opciones)
  return normalizarReporteTotal(respuesta.data)
}

/**
 * El reporte total de un rango, cacheado; solo se pide cuando hay rango.
 *
 * @param {?{desde: string, hasta: string}} rango El rango consultado, o `null`.
 * @returns {object} El resultado de `useQuery`.
 */
export function useReporteTotal(rango) {
  return useQuery({
    queryKey: ["reporte-total", rango?.desde, rango?.hasta],
    queryFn: ({ signal }) => obtenerReporteTotal(rango, { signal }),
    enabled: Boolean(rango),
  })
}
