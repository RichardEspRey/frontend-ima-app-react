import { diasHasta, fechaCorta } from "../lib/fechas"
import { aTextoFecha } from "./CampoFecha"
import { notify } from "./notify"

/**
 * Pide confirmar cuando una fecha capturada todavía no llega.
 *
 * Suele ser un error de dedo en el mes o el año, y el registro desaparece de los
 * reportes hasta que llegue ese día. No se bloquea porque una fecha contable sí puede
 * ser futura a propósito.
 *
 * @param {Array.<{etiqueta: string, fecha: *}>} fechas Lo capturado, con su nombre en pantalla.
 * @param {Date} [hoy] Con qué día comparar; por omisión, hoy.
 * @returns {Promise.<boolean>} `true` si se puede guardar.
 *
 * @example
 * if (!(await confirmarFechaFutura([{ etiqueta: "Fecha del gasto", fecha }]))) return
 */
export async function confirmarFechaFutura(fechas, hoy = new Date()) {
  const futuras = fechas.filter(({ fecha }) => diasHasta(fecha, hoy) > 0)
  if (futuras.length === 0) return true

  return notify.confirmar({
    titulo: "La fecha es futura",
    mensaje: `${futuras.map(({ etiqueta, fecha }) => `${etiqueta}: ${fechaCorta(aTextoFecha(fecha))}`).join(". ")}. Revisa el día, el mes y el año.`,
    confirmar: "Guardar así",
    cancelar: "Corregir",
    peligroso: false,
  })
}
