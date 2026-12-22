import { useState } from "react"

/**
 * Crea un candado que deja correr una sola tarea a la vez.
 *
 * Existe por los guardados dobles: el 2026-12-18 un doble clic mandó dos veces el
 * viaje 659, uno entró y el otro chocó con la etapa que el primero acababa de
 * insertar. El candado se cierra en el mismo instante del clic, sin esperar a que
 * React vuelva a pintar el botón.
 *
 * @param {Function} [alCambiar] Recibe `true` al empezar y `false` al terminar.
 * @returns {Function} Recibe la tarea; si ya hay una en curso, la ignora.
 */
export function crearCandado(alCambiar = () => {}) {
  let ocupado = false
  return async (tarea) => {
    if (ocupado) return undefined
    ocupado = true
    alCambiar(true)
    try {
      return await tarea()
    } finally {
      ocupado = false
      alCambiar(false)
    }
  }
}

/**
 * Un {@link crearCandado} atado al componente, con su bandera para el botón.
 *
 * @returns {{guardando: boolean, conCandado: Function}} La bandera y el candado.
 */
export function useGuardadoUnico() {
  const [guardando, setGuardando] = useState(false)
  const [conCandado] = useState(() => crearCandado(setGuardando))
  return { guardando, conCandado }
}
