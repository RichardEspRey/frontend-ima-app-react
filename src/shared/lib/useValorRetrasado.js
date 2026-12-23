import { useEffect, useState } from "react"

/**
 * Cuánto se espera a que la persona termine de escribir antes de consultar.
 *
 * @type {number}
 */
export const ESPERA_ESCRITURA_MS = 350

/**
 * El mismo valor, pero hasta que deja de cambiar.
 *
 * Es para los filtros que consultan al servidor: sin esto, escribir «Laredo» manda
 * seis consultas y solo sirve la última. El campo se sigue pintando con el valor
 * inmediato; el retrasado es solo para la consulta.
 *
 * @param {*} valor El valor inmediato. Si es un objeto, conviene memorizarlo.
 * @param {number} [espera=ESPERA_ESCRITURA_MS] Milisegundos sin cambios.
 * @returns {*} El último valor que se quedó quieto.
 *
 * @example
 * const filtrosPedidos = useValorRetrasado(filtros)
 */
export function useValorRetrasado(valor, espera = ESPERA_ESCRITURA_MS) {
  const [retrasado, setRetrasado] = useState(valor)

  useEffect(() => {
    const temporizador = setTimeout(() => setRetrasado(valor), espera)
    return () => clearTimeout(temporizador)
  }, [valor, espera])

  return retrasado
}
