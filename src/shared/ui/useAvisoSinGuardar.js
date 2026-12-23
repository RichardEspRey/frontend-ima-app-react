import { useEffect, useRef } from "react"
import { useBlocker } from "react-router-dom"
import { pedir } from "./avisos/cola"
import { contar } from "../lib/plural"

/**
 * Pregunta antes de cambiar de pantalla con cambios sin guardar.
 *
 * Quedarse es la acción principal y también lo que pasa al cerrar el aviso con
 * Escape o fuera de él: solo se sale con el botón que lo dice.
 *
 * @param {number} cambios Cuántos cambios faltan por guardar.
 * @returns {void}
 */
export function useAvisoSinGuardar(cambios) {
  const bloqueo = useBlocker(
    ({ currentLocation, nextLocation }) => cambios > 0 && currentLocation.pathname !== nextLocation.pathname,
  )
  const actual = useRef({ bloqueo, cambios })
  useEffect(() => {
    actual.current = { bloqueo, cambios }
  })

  useEffect(() => {
    if (bloqueo.state !== "blocked") return
    pedir({
      icono: "warning",
      titulo: "¿Salir sin guardar?",
      mensaje: `Se perderá lo que capturaste: ${contar(actual.current.cambios, "cambio")} sin guardar.`,
      valorAlCerrar: false,
      acciones: [
        { texto: "Salir sin guardar", valor: true },
        { texto: "Seguir aquí", valor: false, principal: true },
      ],
    }).then((salir) => {
      const { bloqueo: vigente } = actual.current
      if (vigente.state !== "blocked") return
      if (salir) vigente.proceed()
      else vigente.reset()
    })
  }, [bloqueo.state])
}
