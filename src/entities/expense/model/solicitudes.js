/**
 * Cuántas letras pide, como mínimo, el motivo de una solicitud de eliminación.
 *
 * @type {number}
 */
export const LARGO_MINIMO_MOTIVO = 10

/**
 * Cuánto puede medir el motivo o la nota de revisión.
 *
 * @type {number}
 */
export const LARGO_MAXIMO_MOTIVO = 500

/**
 * Motivos frecuentes que el diálogo ofrece para no escribir desde cero.
 *
 * @readonly
 * @type {Array.<string>}
 */
export const MOTIVOS_SUGERIDOS = ["Gasto duplicado", "Capturado por error", "Monto equivocado, se volverá a capturar"]

/**
 * Revisa el motivo de una solicitud y lo deja limpio para mandarlo.
 *
 * @param {string} texto Lo que escribió la persona.
 * @returns {{ok: boolean, motivo: (string|undefined), error: (string|undefined)}} El motivo o por qué no sirve.
 */
export function validarMotivo(texto) {
  const limpio = String(texto ?? "").replace(/\s+/g, " ").trim()
  if (limpio.length < LARGO_MINIMO_MOTIVO) {
    return { ok: false, error: `Explica por qué hay que eliminarlo (al menos ${LARGO_MINIMO_MOTIVO} letras).` }
  }
  return { ok: true, motivo: limpio.slice(0, LARGO_MAXIMO_MOTIVO) }
}

const montoCorto = (gasto) => {
  if (gasto?.monto === null || gasto?.monto === undefined) return ""
  const moneda = gasto.moneda === "MXN" ? "MXN" : "USD"
  return `${Number(gasto.monto).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${moneda}`
}

/**
 * Una línea que identifica un gasto: proveedor (o descripción), fecha y monto.
 *
 * @param {object} gasto El gasto como lo manda `solicitudes_gastos.php`.
 * @returns {string} Por ejemplo «AutoZone · 2026-12-17 · 125.50 USD».
 */
export function resumenDeGasto(gasto) {
  return [gasto?.proveedor || gasto?.descripcion || "", gasto?.fecha || "", montoCorto(gasto)].filter(Boolean).join(" · ")
}
