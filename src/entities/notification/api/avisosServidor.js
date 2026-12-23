import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ENDPOINTS, post } from "../../../shared/api"
import { intervaloSegunVentana } from "../../../shared/lib/sondeo"
import { SIN_RESPUESTA, conFallo, conRespuesta } from "../model/avisosServidor"
import { LLAVE_AVISOS } from "./suscripciones"

const INTERVALO_MS = 60_000
const INTERVALO_OCULTA_MS = 5 * 60_000

/**
 * Los avisos de una persona, ya calculados por el servidor.
 *
 * @endpoint POST Notifications.php · op=getMisAvisos
 * @param {object} parametros Datos de la consulta.
 * @param {(string|number)} parametros.idUsuario Identificador de la persona.
 * @param {string} [parametros.firma] La de la respuesta anterior; si nada cambió, no se repite la lista.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<object>} `{firma, categorias, al_dia, avisos}` o `{firma, sin_cambios}`.
 * @throws {Error} Si la petición falla o llega incompleta.
 */
export async function obtenerMisAvisos({ idUsuario, firma = "", signal }) {
  const data = await post(ENDPOINTS.notificaciones, "getMisAvisos", { user_id: idUsuario, firma }, { signal })
  if (!data?.sin_cambios && ![data?.categorias, data?.al_dia, data?.avisos].every(Array.isArray)) {
    throw new Error("Los avisos llegaron incompletos")
  }
  return data
}

/**
 * Los avisos del servidor, al día.
 *
 * No anuncia sus fallos: el estado dice qué fuentes puede dar el servidor y las demás las
 * calcula la app.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona. Sin él no consulta.
 * @returns {object} El estado de `conRespuesta`.
 */
export function useAvisosDelServidor(idUsuario) {
  const cliente = useQueryClient()
  const queryKey = [...LLAVE_AVISOS, "servidor", idUsuario]
  const { data = SIN_RESPUESTA } = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const previo = cliente.getQueryData(queryKey) ?? SIN_RESPUESTA
      try {
        return conRespuesta(previo, await obtenerMisAvisos({ idUsuario, firma: previo.firma, signal }))
      } catch (error) {
        if (signal.aborted) throw error
        return conFallo(previo)
      }
    },
    enabled: Boolean(idUsuario),
    refetchInterval: intervaloSegunVentana(INTERVALO_MS, INTERVALO_OCULTA_MS),
    refetchIntervalInBackground: true,
    staleTime: INTERVALO_MS / 2,
    structuralSharing: false,
    meta: { silencioso: true },
  })
  return data
}
