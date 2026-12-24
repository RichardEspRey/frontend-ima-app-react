import { esFaltaDeConexion } from "../../../shared/api"
import { notify } from "../../../shared/ui"
import { guardarViajeEditado } from "../api/edicion"
import { olvidarEspera, ponerEnEspera } from "../api/espera"
import { resumenConservados } from "../model/choques"
import { useRevisarChoques } from "./useRevisarChoques"

/**
 * Guarda un viaje editado: revisa choques, lo manda y, sin conexión, lo deja en espera.
 *
 * `guardar` recibe `{op, tripId, base, datos, etapas, nombrar}`, avisa cómo quedó y devuelve
 * `true` si ya se puede salir de la pantalla.
 *
 * @returns {{guardar: Function, dialogo: object}} El guardado y la ventana de choques por pintar.
 */
export const useGuardarViaje = () => {
  const { revisar, dialogo } = useRevisarChoques()

  const dejarEnEspera = async (viaje, error) => {
    try {
      await ponerEnEspera(viaje)
    } catch (fallo) {
      console.error("No se pudo dejar el viaje en espera:", fallo)
      notify.error(error)
      return false
    }
    await notify.aviso(
      "Tus cambios y archivos quedaron guardados en esta computadora. Se enviarán solos cuando vuelva la conexión, con la app abierta y tu sesión iniciada.",
      "Viaje en espera de conexión",
    )
    return true
  }

  const guardar = async ({ op, tripId, base, datos, etapas, nombrar }) => {
    const titulo = `Viaje ${datos.trip_number || tripId}`
    try {
      const revision = await revisar({ op, tripId, base, datos, etapas, nombrar })
      if (!revision) return false
      const { mensaje, invoicesPendientes, sinRed } = await guardarViajeEditado({ op, tripId, ...revision, alSubir: notify.subida })
      await olvidarEspera(tripId).catch(() => {})
      if (invoicesPendientes && sinRed) {
        return await dejarEnEspera(
          { op, tripId, titulo, invoices: invoicesPendientes },
          new Error("El viaje se guardó, pero los números de invoice no."),
        )
      }
      if (invoicesPendientes) {
        await notify.aviso(
          "El viaje se guardó, pero los números de invoice no. Abre el viaje y guárdalo de nuevo.",
          "Invoices sin guardar",
        )
      } else {
        await notify.exito(resumenConservados(revision.conservados) || mensaje || "Cambios guardados")
      }
      return true
    } catch (error) {
      if (esFaltaDeConexion(error)) return dejarEnEspera({ op, tripId, titulo, base, datos, etapas }, error)
      notify.error(error)
      return false
    }
  }

  return { guardar, dialogo }
}
