import { useCallback, useRef, useState } from 'react';
import EncuestaDialog from '../components/Encuestas/EncuestaDialog';
import { encuestasParaEvento } from '../services/encuestas';
import { RESULTADO_ENCUESTA, encuestasQuePuedeResponder, resultadoSinDialogo } from '../utils/encuestas';

const CERRADO = { open: false, encuestas: [], contextoId: null, titulo: '', textoConfirmar: '' };

export const useEncuestaEvento = () => {
  const [dialogo, setDialogo] = useState(CERRADO);
  const resolver = useRef(null);

  const terminar = useCallback((resultado) => {
    setDialogo(CERRADO);
    resolver.current?.(resultado);
    resolver.current = null;
  }, []);

  const pedirEncuesta = useCallback(async ({ evento, contextoId, titulo, textoConfirmar }) => {
    let encuestas;
    try {
      encuestas = await encuestasParaEvento(evento, contextoId);
    } catch (err) {
      console.warn('Encuestas no disponibles; se sigue sin encuesta.', err);
      return RESULTADO_ENCUESTA.SIN_ENCUESTA;
    }

    const responder = encuestasQuePuedeResponder(encuestas);
    if (responder.length === 0) return resultadoSinDialogo(encuestas);

    return new Promise((resolve) => {
      resolver.current = resolve;
      setDialogo({ open: true, encuestas: responder, contextoId, titulo, textoConfirmar });
    });
  }, []);

  const dialogoEncuesta = (
    <EncuestaDialog
      open={dialogo.open}
      encuestas={dialogo.encuestas}
      contextoId={dialogo.contextoId}
      titulo={dialogo.titulo}
      textoConfirmar={dialogo.textoConfirmar}
      onCancel={() => terminar(RESULTADO_ENCUESTA.CANCELADA)}
      onGuardado={() => terminar(RESULTADO_ENCUESTA.GUARDADA)}
    />
  );

  return { pedirEncuesta, dialogoEncuesta };
};
