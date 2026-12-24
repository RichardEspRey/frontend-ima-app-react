import { useState } from "react"

/**
 * El estado de una sección que se pliega y que no puede esconder errores.
 *
 * Si aparece un error mientras está plegada, se abre sola y se queda abierta.
 *
 * @param {(object|undefined)} errores El mensaje de cada campo de la sección.
 * @returns {{abierta: boolean, alternar: Function, abrir: Function}} El estado y cómo cambiarlo.
 */
export const usePlegable = (errores) => {
  const [plegada, setPlegada] = useState(false)
  const conErrores = Object.values(errores ?? {}).some(Boolean)
  if (conErrores && plegada) setPlegada(false)

  return {
    abierta: !plegada || conErrores,
    alternar: () => setPlegada((antes) => !antes),
    abrir: () => setPlegada(false),
  }
}
