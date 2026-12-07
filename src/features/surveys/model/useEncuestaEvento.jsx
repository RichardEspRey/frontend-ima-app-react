import { useCallback, useRef, useState } from "react"
import {
  RESULTADO_ENCUESTA,
  encuestasParaEvento,
  encuestasQuePuedeResponder,
  resultadoSinDialogo,
} from "../../../entities/survey"
import { EncuestaDialog } from "../ui/EncuestaDialog"

const CERRADO = { abierto: false, encuestas: [], contextoId: null, titulo: "", textoConfirmar: "" }

/**
 * Pide la encuesta de una acción antes de hacerla.
 *
 * `pedirEncuesta` pregunta al servidor qué encuestas tocan; si la persona puede
 * contestar alguna, abre el formulario y espera. Devuelve un valor de
 * `RESULTADO_ENCUESTA`: con `cancelada` la acción no se hace; con `guardada` se
 * hace sin otra confirmación; con `pendiente` o `sin_encuesta`, como siempre.
 * Si el servidor no responde, sigue como `sin_encuesta` para no frenar la operación.
 *
 * @returns {{pedirEncuesta: Function, dialogoEncuesta: object}} La función y el diálogo a renderizar.
 *
 * @example
 * const { pedirEncuesta, dialogoEncuesta } = useEncuestaEvento()
 * const resultado = await pedirEncuesta({ evento: EVENTO_ENCUESTA.SALIDA_VIAJE, contextoId: tripId, titulo, textoConfirmar })
 */
export function useEncuestaEvento() {
  const [dialogo, setDialogo] = useState(CERRADO)
  const resolver = useRef(null)

  const terminar = useCallback((resultado) => {
    setDialogo(CERRADO)
    resolver.current?.(resultado)
    resolver.current = null
  }, [])

  const pedirEncuesta = useCallback(async ({ evento, contextoId, titulo, textoConfirmar }) => {
    let encuestas
    try {
      encuestas = await encuestasParaEvento(evento, contextoId)
    } catch (fallo) {
      console.warn("Encuestas no disponibles; se sigue sin encuesta.", fallo)
      return RESULTADO_ENCUESTA.SIN_ENCUESTA
    }

    const responder = encuestasQuePuedeResponder(encuestas)
    if (responder.length === 0) return resultadoSinDialogo(encuestas)

    return new Promise((resolve) => {
      resolver.current = resolve
      setDialogo({ abierto: true, encuestas: responder, contextoId, titulo, textoConfirmar })
    })
  }, [])

  const dialogoEncuesta = (
    <EncuestaDialog
      abierto={dialogo.abierto}
      encuestas={dialogo.encuestas}
      contextoId={dialogo.contextoId}
      titulo={dialogo.titulo}
      textoConfirmar={dialogo.textoConfirmar}
      onCancelar={() => terminar(RESULTADO_ENCUESTA.CANCELADA)}
      onGuardado={() => terminar(RESULTADO_ENCUESTA.GUARDADA)}
    />
  )

  return { pedirEncuesta, dialogoEncuesta }
}
