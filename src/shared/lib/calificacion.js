/**
 * Sobre cuánto se califica, salvo que el servidor diga otra cosa.
 *
 * @type {number}
 */
export const BASE_CALIFICACION = 100

/**
 * Si un valor se puede tratar como número.
 *
 * @param {*} valor El valor.
 * @returns {boolean} Si es un número válido.
 */
const esNumero = (valor) => valor !== null && valor !== undefined && valor !== "" && !Number.isNaN(Number(valor))

/**
 * Una calificación con un decimal, o una raya si no hay.
 *
 * @param {?number} valor La calificación.
 * @returns {string} El texto.
 */
export function formatoCalificacion(valor) {
  return esNumero(valor) ? Number(valor).toFixed(1) : "—"
}

/**
 * En qué tramo cae una calificación, para el color.
 *
 * @param {?number} valor La calificación.
 * @param {number} [base] Sobre cuánto se califica.
 * @returns {string} `excelente` (≥ 90 %), `bien` (≥ 70 %), `regular` (≥ 50 %), `mal` o `sin`.
 */
export function nivelCalificacion(valor, base = BASE_CALIFICACION) {
  if (!esNumero(valor) || !base) return "sin"
  const parte = Number(valor) / base
  if (parte >= 0.9) return "excelente"
  if (parte >= 0.7) return "bien"
  if (parte >= 0.5) return "regular"
  return "mal"
}
