import { esCancelacion, mensajeDeError } from "../api/errors"
import { usarCola } from "./avisos/cola"
import { notify } from "./notify"

/**
 * Avisa, sin interrumpir, que algo no cargó o no se completó.
 *
 * Es para los fallos que antes solo iban a la consola: la persona veía una tabla
 * vacía y entendía que no había datos. Las cancelaciones se callan y un aviso que
 * ya está en pantalla no se repite.
 *
 * @param {string} titulo Qué no se pudo hacer, sin punto final.
 * @param {*} error Lo que falló.
 * @returns {void}
 *
 * @example
 * avisarFallo("No se pudieron cargar los viajes", error)
 */
export function avisarFallo(titulo, error) {
  console.error(titulo, error)
  if (esCancelacion(error)) return
  const motivo = mensajeDeError(error, "")
  const mensaje = motivo ? `${titulo}. ${motivo}` : `${titulo}.`
  const yaVisible = usarCola.getState().flotantes.some((aviso) => aviso.mensaje === mensaje)
  if (!yaVisible) notify.discreto(mensaje)
}
