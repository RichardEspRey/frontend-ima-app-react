import { useCallback, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { agruparPorDia, avisosDeBL, llaveNotificaciones, useNotificaciones } from "../../../entities/notification"
import { useAvisosDeInspecciones, useRecibeAvisoInspeccion } from "../../../entities/maintenance-point"
import { useNomenclaturasDeViajes } from "../../../entities/trip"
import { useSesion } from "../../../shared/auth"
import { useAvisosDerivados } from "./useAvisosDerivados"
import { useEstadoDeAvisos } from "./useEstadoDeAvisos"

/**
 * Las tres vistas de la campana.
 *
 * @readonly
 * @enum {string}
 */
export const FILTRO_CAMPANA = {
  TODAS: "todas",
  NO_LEIDAS: "noLeidas",
  LEIDAS: "leidas",
}

/**
 * Quita de la lista las notificaciones que la persona quitó con la ✕.
 *
 * @param {Array.<object>} notificaciones Las notificaciones.
 * @param {Set.<string>} ocultas Los identificadores quitados.
 * @returns {Array.<object>} Las que siguen en la campana.
 *
 * @example
 * sinOcultas([{ id: "1" }, { id: "2" }], new Set(["1"])) // [{ id: "2" }]
 */
export function sinOcultas(notificaciones, ocultas) {
  return notificaciones.filter((una) => !ocultas.has(String(una.id)))
}

/**
 * Cada cuánto se vuelven a pedir las inspecciones para avisar de las nuevas.
 *
 * @type {number}
 */
export const INTERVALO_INSPECCIONES_MS = 60000

/**
 * Cada cuánto se piden las inspecciones con la ventana oculta. No se detiene,
 * porque el aviso suena y quien minimizó la app cuenta con oírlo.
 *
 * @type {number}
 */
export const INTERVALO_INSPECCIONES_OCULTA_MS = 120000

/**
 * Cada cuánto se vuelve a pedir quién recibe el aviso de inspección.
 *
 * @type {number}
 */
export const INTERVALO_SUSCRIPCION_MS = 300000

/**
 * Lleva el estado de la campana de notificaciones.
 *
 * No sondea por su cuenta: lee la misma caché que el aviso emergente, que es
 * quien pregunta al servidor y quien refresca la lista cuando llega algo. Al
 * abrir la campana se vuelve a pedir, para que lo que se ve esté al día.
 * Qué se ha leído y qué se quitó sale de {@link useEstadoDeAvisos}: se guarda
 * en la cuenta y por eso es igual en todos los navegadores. Solo cuenta como leída la que
 * se abre con un clic; abrir o cerrar la campana no marca nada. La ✕ de cada
 * renglón la quita para que no se acumule; «Limpiar leídas» quita de una vez
 * todas las leídas y se puede deshacer.
 *
 * A los BL firmados se suman las inspecciones que llegan a Reparaciones, solo
 * para quien está en la lista de Inspecciones de Notificaciones manager, y los
 * avisos calculados en el front: diesel, sin fallas, sin inspección,
 * programación y despacho.
 *
 * @returns {object} Lo que el componente necesita para pintarse.
 */
export function useCampanaNotificaciones() {
  const { usuario, esTotal } = useSesion()
  const queryClient = useQueryClient()
  const recibeInspecciones = useRecibeAvisoInspeccion(usuario?.id)
  const { vistas, ocultas, marcarLeidas, quitar, devolver } = useEstadoDeAvisos(usuario?.id)
  const { data: delServidor = [] } = useNotificaciones(usuario?.id)
  const { avisos: inspecciones } = useAvisosDeInspecciones({ enabled: recibeInspecciones })
  const { avisos: derivados } = useAvisosDerivados()
  const notificaciones = useMemo(
    () =>
      sinOcultas([...avisosDeBL(delServidor), ...inspecciones, ...derivados], ocultas).sort((a, b) =>
        String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")),
      ),
    [delServidor, inspecciones, derivados, ocultas],
  )
  const [filtro, setFiltro] = useState(FILTRO_CAMPANA.TODAS)
  const nomenclaturas = useNomenclaturasDeViajes(delServidor.map((una) => una.trip_id))

  const sinLeer = useMemo(
    () => notificaciones.filter((una) => !vistas.has(String(una.id))).length,
    [notificaciones, vistas],
  )

  const grupos = useMemo(() => {
    const visibles = notificaciones.filter((una) => {
      if (filtro === FILTRO_CAMPANA.NO_LEIDAS) return !vistas.has(String(una.id))
      if (filtro === FILTRO_CAMPANA.LEIDAS) return vistas.has(String(una.id))
      return true
    })
    return agruparPorDia(visibles)
  }, [notificaciones, vistas, filtro])

  const marcarLeida = useCallback((notificacion) => marcarLeidas([notificacion.id]), [marcarLeidas])

  const ocultar = useCallback((notificacion) => quitar([notificacion.id]), [quitar])

  const leidas = useMemo(
    () => notificaciones.filter((una) => vistas.has(String(una.id))).length,
    [notificaciones, vistas],
  )

  const marcarTodasLeidas = useCallback(
    () => marcarLeidas(notificaciones.map((una) => una.id)),
    [notificaciones, marcarLeidas],
  )

  const limpiarLeidas = useCallback(() => {
    const ids = notificaciones.filter((una) => vistas.has(String(una.id))).map((una) => String(una.id))
    if (ids.length > 0) quitar(ids)
    return ids
  }, [notificaciones, vistas, quitar])

  const refrescar = useCallback(
    () => queryClient.invalidateQueries({ queryKey: llaveNotificaciones(usuario?.id) }),
    [queryClient, usuario?.id],
  )

  const estaLeida = useCallback((notificacion) => vistas.has(String(notificacion.id)), [vistas])

  const viajeDe = useCallback(
    (notificacion) => {
      if (!notificacion.trip_id) return notificacion.mensaje
      const viaje = nomenclaturas.get(String(notificacion.trip_id)) || "Viaje"
      return notificacion.documentos > 1 ? `${viaje} · ${notificacion.documentos} documentos` : viaje
    },
    [nomenclaturas],
  )

  return {
    notificaciones,
    grupos,
    sinLeer,
    leidas,
    filtro,
    setFiltro,
    estaLeida,
    viajeDe,
    marcarLeida,
    ocultar,
    marcarTodasLeidas,
    limpiarLeidas,
    devolverOcultas: devolver,
    refrescar,
    puedeAdministrar: esTotal,
  }
}
