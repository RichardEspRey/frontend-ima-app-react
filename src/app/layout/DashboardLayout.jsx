import React, { Suspense, useCallback, useEffect, useRef } from 'react';
import { Box } from '../../shared/ui/piezas';
import Sidebar from './Sidebar';
import Header from './Header';
import { migasDe } from './migas';
import { SinPermiso } from './SinPermiso';
import { puedeVerRuta } from '../navigation/accesoRutas';
import { precargarPantallas } from '../navigation/precarga';
import { Outlet, useLocation } from 'react-router-dom';

import { useAuthStore } from '../../entities/session';
import { ViajesEnEspera, mantenerViajesSinConexion } from '../../entities/trip';
import { useAvisoDeNotificaciones } from '../../features/notifications';
import { AvisoNovedades } from '../../features/novedades';
import { AvisoSinConexion, ENTRADA_PANTALLA_SX, ErrorBoundary, PantallaEsqueleto, useCargaVisible } from '../../shared/ui';
import { sondear } from '../../shared/lib/sondeo';

const PERMISOS_MS = 15 * 1000;
const PERMISOS_MINIMO_MS = 3 * 1000;

const CargandoPantalla = () => {
  const visible = useCargaVisible(true);
  return <div data-cargando-pantalla>{visible && <PantallaEsqueleto />}</div>;
};

/**
 * El marco de las pantallas con sesión: menú lateral, encabezado y contenido.
 *
 * También mantiene al día los permisos de la persona: los pide cada 15 segundos
 * con la ventana a la vista, al volver a la ventana y al cambiar de pantalla (si
 * la última consulta tiene más de 3 segundos). Así un permiso que se quita en el
 * Gestor de accesos se aplica en segundos, aunque la persona se quede en la misma
 * pantalla, sin tener que salir y volver a entrar.
 *
 * Cada pantalla comprueba aquí su permiso ({@link puedeVerRuta}): esconderla del menú no
 * basta, porque también se llega por un aviso o un enlace.
 *
 * @returns {object} El marco renderizado.
 */
const DashboardLayout = () => {
  const { user, fetchPermissions, userPermissions } = useAuthStore();
  const { pathname } = useLocation();
  const permitida = puedeVerRuta(pathname, {
    esAdmin: String(user?.tipo_usuario ?? '').trim().toLowerCase() === 'admin',
    permisos: userPermissions,
  });

  useAvisoDeNotificaciones(user?.id);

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
          <ErrorBoundary clave={pathname} usuario={user?.id}>
            <Suspense fallback={<CargandoPantalla />}>
              {permitida ? <Outlet /> : <SinPermiso />}
            </Suspense>
          </ErrorBoundary>
        </Box>
      </div>
    </div>
  );
};

export default DashboardLayout;
