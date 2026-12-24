import React, { Suspense, useCallback, useEffect, useRef } from 'react';
import { Box } from '@/components/ui/piezas';
import { toast } from 'react-toastify';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import AvisoSinConexion from '../components/AvisoSinConexion';
import ViajesEnEspera from '../components/ViajesEnEspera';
import ErrorBoundary from '../components/ErrorBoundary';
import { AvisoNovedades } from '../components/DialogoNovedades';
import { Outlet, useLocation } from 'react-router-dom';

import { useAuthStore } from '../store/useAuthStore';
import notiSound from '../assets/sounds/update.mp3';
import { mantenerViajesSinConexion } from '../services/viajesSinConexion';
import { sondear, EVENTO_NOTIFICACIONES_NUEVAS } from '../utils/sondeo';
import { ENTRADA_PANTALLA_SX } from '../styles/transiciones';
import { PantallaCargando } from '../components/ui/cargando';
import { precargarPantallas } from '../navigation/pantallas';
import { migasDe } from '../utils/migas';
import { puedeVerRuta } from '../utils/accesoRutas';
import { anunciosDeBL } from '../utils/avisos';
import SinPermiso from '../components/SinPermiso';

const PERMISOS_MS = 15 * 1000;
const PERMISOS_MINIMO_MS = 3 * 1000;
const NOTIFICACIONES_MS = 30 * 1000;
const NOTIFICACIONES_OCULTA_MS = 60 * 1000;

const DashboardLayout = () => {
  const { user, fetchPermissions, userPermissions } = useAuthStore();
  const { pathname } = useLocation();
  const permitida = puedeVerRuta(pathname, {
    esAdmin: String(user?.tipo_usuario ?? '').trim().toLowerCase() === 'admin',
    permisos: userPermissions,
  });

  useEffect(() => { precargarPantallas(); }, []);

  useEffect(() => (user?.id ? mantenerViajesSinConexion() : undefined), [user?.id]);

  useEffect(() => {
    const nombre = migasDe(pathname).at(-1)?.nombre;
    document.title = nombre ? `${nombre} · IMA Express` : 'IMA Express';
  }, [pathname]);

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

        anunciosDeBL(data.notifications).forEach((texto) => toast.info(texto, { position: 'bottom-right' }));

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
    <div className="flex h-screen overflow-hidden bg-bg">
      <Sidebar />
      {user?.id && <AvisoNovedades key={user.id} usuarioId={user.id} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <AvisoSinConexion />
        {user?.id && <ViajesEnEspera key={user.id} usuarioId={user.id} />}
        <Box
          component="main"
          key={pathname}
          className="flex-1 overflow-y-auto px-4 py-5 lg:px-7 lg:py-6"
          sx={ENTRADA_PANTALLA_SX}
        >
          <ErrorBoundary clave={pathname}>
            <Suspense fallback={<PantallaCargando />}>
              {permitida ? <Outlet /> : <SinPermiso />}
            </Suspense>
          </ErrorBoundary>
        </Box>
      </div>
    </div>
  );
};

export default DashboardLayout;
