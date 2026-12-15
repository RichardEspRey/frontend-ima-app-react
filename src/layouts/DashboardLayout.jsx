import React, { useCallback, useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import { Outlet, useLocation } from 'react-router-dom';

import { useAuthStore } from '../store/useAuthStore';
import { useAvisoDeNotificaciones } from '../features/notifications';
import { COLOR } from '../shared/ui/tokens';
import { ENTRADA_PANTALLA_SX, ErrorBoundary } from '../shared/ui';
import { sondear } from '../shared/lib/sondeo';

const PERMISOS_MS = 15 * 1000;
const PERMISOS_MINIMO_MS = 3 * 1000;

/**
 * El marco de las pantallas con sesión: menú lateral, encabezado y contenido.
 *
 * También mantiene al día los permisos de la persona: los pide cada 15 segundos
 * con la ventana a la vista, al volver a la ventana y al cambiar de pantalla (si
 * la última consulta tiene más de 3 segundos). Así un permiso que se quita en el
 * Gestor de accesos se aplica en segundos, aunque la persona se quede en la misma
 * pantalla, sin tener que salir y volver a entrar.
 *
 * @returns {object} El marco renderizado.
 */
const DashboardLayout = () => {
  const { user, fetchPermissions } = useAuthStore();
  const { pathname } = useLocation();

  useAvisoDeNotificaciones(user?.id);

  const ultimaConsultaPermisos = useRef(0);
  const refrescarPermisos = useCallback(() => {
    if (!user?.id) return undefined;
    ultimaConsultaPermisos.current = Date.now();
    return fetchPermissions(user.id);
  }, [user?.id, fetchPermissions]);

  useEffect(() => {
    if (!user?.id) return;

    return sondear(refrescarPermisos, {
      visibleMs: PERMISOS_MS,
      ocultoMs: null,
    });
  }, [user?.id, refrescarPermisos]);

  const refrescarSiHaceRato = useCallback(() => {
    if (Date.now() - ultimaConsultaPermisos.current < PERMISOS_MINIMO_MS) return;
    refrescarPermisos();
  }, [refrescarPermisos]);

  useEffect(() => {
    refrescarSiHaceRato();
  }, [pathname, refrescarSiHaceRato]);

  useEffect(() => {
    window.addEventListener('focus', refrescarSiHaceRato);
    return () => window.removeEventListener('focus', refrescarSiHaceRato);
  }, [refrescarSiHaceRato]);

  return (
    <Box
      sx={{
        display: 'flex',
        height: '100vh',
        bgcolor: COLOR.LIENZO,
        overflow: 'hidden',
        fontFamily: '"Roboto", "Segoe UI", Arial, sans-serif'
      }}
    >
      <Sidebar />
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Header />
        <Box
          key={pathname}
          sx={{
            flex: 1,
            overflowY: 'auto',
            p: { xs: 2, md: 4 },
            '&::-webkit-scrollbar': { width: '8px' },
            '&::-webkit-scrollbar-thumb': { bgcolor: COLOR.BORDE_FUERTE, borderRadius: '4px' },
            '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
            ...ENTRADA_PANTALLA_SX,
          }}
        >
          <ErrorBoundary clave={pathname}>
            <Outlet />
          </ErrorBoundary>
        </Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;
