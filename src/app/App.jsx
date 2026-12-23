import React, { useEffect, useRef } from 'react';
import AppRouter from './navigation/AppRouter';
import { ejecutarActualizacion, useActualizacion } from '../shared/lib/actualizacion';
import notiSound from '../assets/sounds/Update2.mp3';
import { QueryProvider } from './providers/QueryProvider';
import { ThemeProvider } from './providers/ThemeProvider';
import { instalarErroresGlobales } from './erroresGlobales';
import { notify } from '../shared/ui';
import { SessionProvider } from './providers/SessionProvider';
import { useAuthStore } from '../entities/session';

/**
 * La aplicación: proveedores, avisos de versión nueva y rutas.
 *
 * @returns {object} El componente renderizado.
 */
const App = () => {
  const { fase, version } = useActualizacion();
  const numero = /^\d/.test(version ?? '') ? ` ${version}` : '';
  const versionAvisada = useRef(null);
  const quitarAviso = useRef(null);
  const usuarioId = useAuthStore((estado) => estado.user?.id);

  useEffect(() => { window.electron?.zoomDeUsuario?.(usuarioId ?? null); }, [usuarioId]);

  useEffect(() => instalarErroresGlobales(), []);

  useEffect(() => {
    if (fase !== 'disponible' || versionAvisada.current === version) return;
    versionAvisada.current = version;

    quitarAviso.current = notify.conAccion(
      `Nueva versión${numero} disponible. Haz clic aquí para actualizar.`,
      () => ejecutarActualizacion('descargar'),
    );

    const sonido = new Audio(notiSound);
    sonido.play().catch(() => {});
  }, [fase, version, numero]);

  useEffect(() => {
    if (fase === 'descargando') quitarAviso.current?.();
  }, [fase]);

  return (
      <ThemeProvider>
      <QueryProvider>
        <SessionProvider>
        <AppRouter />
        </SessionProvider>
      </QueryProvider>
      </ThemeProvider>
  );
};

export default App;
