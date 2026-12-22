import { useCallback, useEffect, useState } from "react"

import { guardarEstadoDeAvisos, obtenerEstadoDeAvisos } from "../../../entities/notification"
import { sondear } from "../../../shared/lib/sondeo"
import {
  EVENTO_NOTIFICACIONES_LOCALES,
  leerEstado,
  mismoEstado,
  registrarCambios,
  sincronizarEstado,
} from "./estadoDeAvisos"

/**
 * Cada cuánto se trae lo marcado en otros navegadores, con la ventana a la vista.
 *
 * @type {number}
 */
export const INTERVALO_ESTADO_MS = 60_000

/**
 * Cuánto se espera después de un clic para enviar juntos los que vengan seguidos.
 *
 * @type {number}
 */
export const ESPERA_ANTES_DE_ENVIAR_MS = 800

const API = { obtener: obtenerEstadoDeAvisos, enviar: guardarEstadoDeAvisos }

/**
 * Lo leído y lo quitado de la campana, compartido entre navegadores.
 *
 * El dato vive en la cuenta y el navegador lleva una copia: marcar se ve al
 * instante y se envía después. No pasa por TanStack Query porque lo que se
 * pinta es la copia con los cambios pendientes encima, no la respuesta.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona.
 * @returns {{vistas: Set.<string>, ocultas: Set.<string>, marcarLeidas: Function, quitar: Function, devolver: Function}}
 *   El estado y las tres acciones; cada una recibe una lista de identificadores.
 */
export function useEstadoDeAvisos(idUsuario) {
  const [estado, setEstado] = useState(() => leerEstado(idUsuario))

  useEffect(() => {
    let vigente = true
    let temporizador = null

    const releer = () => {
      const actual = leerEstado(idUsuario)
      setEstado((previo) => (mismoEstado(previo, actual) ? previo : actual))
    }
    releer()
    if (!idUsuario) return undefined

    const compartir = async () => {
      const listo = await sincronizarEstado(idUsuario, API)
      if (listo && vigente) releer()
    }
    const alCambiar = () => {
      releer()
      clearTimeout(temporizador)
      temporizador = setTimeout(compartir, ESPERA_ANTES_DE_ENVIAR_MS)
    }

    window.addEventListener(EVENTO_NOTIFICACIONES_LOCALES, alCambiar)
    const detener = sondear(compartir, { visibleMs: INTERVALO_ESTADO_MS, ocultoMs: null })
    return () => {
      vigente = false
      clearTimeout(temporizador)
      detener()
      window.removeEventListener(EVENTO_NOTIFICACIONES_LOCALES, alCambiar)
    }
  }, [idUsuario])

  const cambiar = useCallback(
    (ids, cambio) => {
      registrarCambios(idUsuario, ids, cambio)
      window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_LOCALES))
    },
    [idUsuario],
  )

  const marcarLeidas = useCallback((ids) => cambiar(ids, { leido: 1 }), [cambiar])
  const quitar = useCallback((ids) => cambiar(ids, { oculto: 1 }), [cambiar])
  const devolver = useCallback((ids) => cambiar(ids, { oculto: 0 }), [cambiar])

  return { vistas: estado.vistas, ocultas: estado.ocultas, marcarLeidas, quitar, devolver }
}
