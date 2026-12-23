import React, { useCallback, useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { toast } from 'react-toastify';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import AvisoSinConexion from '../components/AvisoSinConexion';
import ErrorBoundary from '../components/ErrorBoundary';
import { AvisoNovedades } from '../components/DialogoNovedades';
import { Outlet, useLocation } from 'react-router-dom';

import { useAuthStore } from '../store/useAuthStore';
import notiSound from '../assets/sounds/update.mp3';
import { sondear, EVENTO_NOTIFICACIONES_NUEVAS } from '../utils/sondeo';
import { ENTRADA_PANTALLA_SX } from '../styles/transiciones';

const PERMISOS_MS = 15 * 1000;
const PERMISOS_MINIMO_MS = 3 * 1000;
const NOTIFICACIONES_MS = 30 * 1000;
const NOTIFICACIONES_OCULTA_MS = 60 * 1000;

const DashboardLayout = () => {
  const { user, fetchPermissions } = useAuthStore();
  const { pathname } = useLocation();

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

  useEffect(() => {
    if (!user?.id) return;

    const apiHost = import.meta.env.VITE_API_HOST;

    const pollNotifications = async () => {
      try {
        const formData = new FormData();
        formData.append('op', 'getNew');
        formData.append('user_id', user.id);

        const response = await fetch(`${apiHost}/Notifications.php`, {
          method: 'POST',
          body: formData,
        });
        const data = await response.json();

        if (data.status !== 'success' || !Array.isArray(data.notifications) || data.notifications.length === 0) return;

        data.notifications.forEach((n) => {
          toast.info(n.Mensaje, { position: 'top-right' });
        });

        new Audio(notiSound).play().catch(() => {});
        window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_NUEVAS));
      } catch (error) {
        console.error('[Notifications] Error al consultar notificaciones:', error);
      }
    };

    return sondear(pollNotifications, {
      visibleMs: NOTIFICACIONES_MS,
      ocultoMs: NOTIFICACIONES_OCULTA_MS,
    });
  }, [user?.id]);

  return (
    <Box 
      sx={{ 
        display: 'flex', 
        height: '100vh', 
        bgcolor: '#f8fafc',
        overflow: 'hidden',
        fontFamily: '"Roboto", "Segoe UI", Arial, sans-serif'
      }}
    >
      <Sidebar />
      {user?.id && <AvisoNovedades key={user.id} usuarioId={user.id} />}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Header />
        <AvisoSinConexion />
        <Box 
          key={pathname}
          sx={{ 
            flex: 1, 
            overflowY: 'auto', 
            p: { xs: 2, md: 4 }, 
            '&::-webkit-scrollbar': { width: '8px' },
            '&::-webkit-scrollbar-thumb': { bgcolor: '#cbd5e1', borderRadius: '4px' },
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