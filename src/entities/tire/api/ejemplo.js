import { hoyLocal } from "../../../shared/lib/formato"
import { posicionesDe } from "../model/llanta"

const CAMIONES = ["101", "102", "103", "105", "108", "110", "112", "115", "118", "120"]
const CAJAS = ["C-201", "C-202", "C-204", "C-207", "C-209", "C-211", "C-214", "C-216"]

/**
 * Números al azar que salen siempre iguales, para que el ejemplo no cambie al recargar.
 *
 * @param {number} semilla El punto de partida.
 * @returns {Function} Da un número entre 0 y 1 cada vez que se llama.
 */
function aleatorio(semilla) {
  let a = semilla
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const haceDias = (dias) => {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() - dias)
  return hoyLocal(fecha)
}

const generar = (tipo, nombres, semilla) => {
  const azar = aleatorio(semilla)
  return nombres.map((unidad, indice) => ({
    id: `${tipo}-${indice + 1}`,
    unidad,
    tipo,
    llantas: Object.fromEntries(
      posicionesDe(tipo).map((posicion) => {
        const dias = 8 + Math.floor(azar() * 290)
        return [posicion, { fecha: haceDias(dias), millas: Math.round((dias * (220 + azar() * 180)) / 10) * 10 }]
      }),
    ),
  }))
}

/**
 * Unidades inventadas para enseñar la pantalla mientras no hay endpoint.
 *
 * @returns {Array.<object>} Diez camiones y ocho cajas; ninguno es real.
 */
export const unidadesDeEjemplo = () => [
  ...generar("camion", CAMIONES, 20261215),
  ...generar("caja", CAJAS, 1215),
]
