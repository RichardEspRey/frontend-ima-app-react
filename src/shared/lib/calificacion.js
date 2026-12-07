/**
 * Una calificación de 1 a 5 con un decimal, o una raya si no hay.
 *
 * @param {?number} promedio El promedio.
 * @returns {string} El texto.
 */
export function formatoCalificacion(promedio) {
  if (promedio === null || promedio === undefined || Number.isNaN(Number(promedio))) return "—"
  return Number(promedio).toFixed(1)
}

/**
 * En qué tramo cae un promedio de 1 a 5, para el color.
 *
 * @param {?number} promedio El promedio.
 * @returns {string} `excelente` (≥ 4.5), `bien` (≥ 3.5), `regular` (≥ 2.5), `mal` o `sin`.
 */
export function nivelCalificacion(promedio) {
  const n = Number(promedio)
  if (promedio === null || promedio === undefined || Number.isNaN(n)) return "sin"
  if (n >= 4.5) return "excelente"
  if (n >= 3.5) return "bien"
  if (n >= 2.5) return "regular"
  return "mal"
}
