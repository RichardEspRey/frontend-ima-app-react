/**
 * La forma vacía de lo que devuelve `reporte_total.php`.
 *
 * `gastos_operacion` es una lista plana de `{concepto, monto}`;
 * `gastos_administracion` va por tipo → categorías → subcategorías, cada nivel
 * con `id`, `concepto` y `monto`.
 *
 * @readonly
 */
export const REPORTE_TOTAL_VACIO = Object.freeze({
  ventas_totales: 0,
  gastos_operacion: [],
  gastos_administracion: [],
})

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

/**
 * Completa la respuesta del reporte con la forma vacía, para que nunca falte una lista.
 *
 * @param {?object} datos El campo `data` de la respuesta.
 * @returns {object} El reporte con `ventas_totales`, `gastos_operacion` y `gastos_administracion`.
 */
export function normalizarReporteTotal(datos) {
  return {
    ventas_totales: Number(datos?.ventas_totales ?? 0),
    gastos_operacion: Array.isArray(datos?.gastos_operacion) ? datos.gastos_operacion : [],
    gastos_administracion: Array.isArray(datos?.gastos_administracion) ? datos.gastos_administracion : [],
  }
}

/**
 * Suma el `monto` de una lista de conceptos.
 *
 * @param {Array.<{monto: *}>} lista Los conceptos.
 * @returns {number} La suma; los montos que no son número cuentan como cero.
 */
export const sumarMontos = (lista = []) => lista.reduce((suma, g) => suma + (Number(g?.monto) || 0), 0)

/**
 * Los totales del estado de resultados.
 *
 * @param {object} reporte Salida de `normalizarReporteTotal`.
 * @returns {{operacion: number, administracion: number, utilidad: number}} Los gastos de cada
 *   bloque y la utilidad de operación (ventas menos ambos).
 */
export function totalesReporte(reporte) {
  const operacion = sumarMontos(reporte.gastos_operacion)
  const administracion = sumarMontos(reporte.gastos_administracion)
  return { operacion, administracion, utilidad: Number(reporte.ventas_totales || 0) - operacion - administracion }
}

/**
 * Una fecha `YYYY-MM-DD` escrita completa, sin pasar por `Date` para no correrla un día.
 *
 * @param {string} iso La fecha.
 * @returns {string} Por ejemplo «1 de enero de 2026»; lo que no se entiende se devuelve tal cual.
 */
export function fechaLarga(iso) {
  const [anio, mes, dia] = String(iso ?? "").split("-").map(Number)
  if (!anio || !mes || !dia || mes > 12) return iso ?? ""
  return `${dia} de ${MESES[mes - 1]} de ${anio}`
}

/**
 * Si un rango de fechas `YYYY-MM-DD` se puede consultar.
 *
 * @param {string} desde Inicio.
 * @param {string} hasta Fin.
 * @returns {boolean} `true` si están las dos y el inicio no va después del fin.
 */
export const rangoReporteValido = (desde, hasta) => Boolean(desde) && Boolean(hasta) && desde <= hasta
