import { useCallback, useEffect, useState } from 'react';
import { enviar, obtener } from '../services/estadoAvisos';
import { sondear } from '../utils/sondeo';
import {
  EVENTO_NOTIFICACIONES_LOCALES,
  leerEstado,
  mismoEstado,
  registrarCambios,
  sincronizarEstado,
} from '../utils/notificacionesLocales';

const COMPARTIR_MS = 60 * 1000;
const ESPERA_ANTES_DE_ENVIAR_MS = 800;

export function useEstadoAvisos(usuarioId) {
  const [estado, setEstado] = useState(() => leerEstado(usuarioId));

  useEffect(() => {
    let vigente = true;
    let temporizador = null;

    const releer = () => {
      const actual = leerEstado(usuarioId);
      setEstado((previo) => (mismoEstado(previo, actual) ? previo : actual));
    };
    releer();
    if (!usuarioId) return undefined;

    const compartir = async () => {
      const listo = await sincronizarEstado(usuarioId, { obtener, enviar });
      if (listo && vigente) releer();
    };
    const alCambiar = () => {
      releer();
      clearTimeout(temporizador);
      temporizador = setTimeout(compartir, ESPERA_ANTES_DE_ENVIAR_MS);
    };

    window.addEventListener(EVENTO_NOTIFICACIONES_LOCALES, alCambiar);
    const detener = sondear(compartir, { visibleMs: COMPARTIR_MS, ocultoMs: null });
    return () => {
      vigente = false;
      clearTimeout(temporizador);
      detener();
      window.removeEventListener(EVENTO_NOTIFICACIONES_LOCALES, alCambiar);
    };
  }, [usuarioId]);

  const cambiar = useCallback(
    (ids, cambio) => {
      registrarCambios(usuarioId, ids, cambio);
      window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_LOCALES));
    },
    [usuarioId]
  );

  const marcarLeidas = useCallback((ids) => cambiar(ids, { leido: 1 }), [cambiar]);
  const quitar = useCallback((ids) => cambiar(ids, { oculto: 1 }), [cambiar]);
  const devolver = useCallback((ids) => cambiar(ids, { oculto: 0 }), [cambiar]);

  return { leidas: estado.leidas, ocultas: estado.ocultas, marcarLeidas, quitar, devolver };
}
