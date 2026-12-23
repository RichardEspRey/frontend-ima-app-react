import React, { useState } from 'react';
import { createHashRouter, Navigate, Route, RouterProvider, Routes, useRouteError } from 'react-router-dom';

import { useAuthStore } from '../../entities/session'; 
import { AnuncioCarga } from '../../shared/ui';
import { CircularProgress } from '../../shared/ui/piezas';
import LoginPage from '../../pages/login/LoginPage.jsx';
import DashboardLayout from '../layout/DashboardLayout';
import { pantalla } from './precarga';

const InicioPage = pantalla(() => import('../../pages/inicio/InicioPage.jsx').then((modulo) => ({ default: modulo.InicioPage })));
const ConductoresPage = pantalla(() => import('../../pages/unidades/ConductoresPage.jsx'));
const AdminViajesPage = pantalla(() => import('../../pages/viajes/AdminViajesPage.jsx'));
const CamionesPage = pantalla(() => import('../../pages/unidades/CamionesPage.jsx'));
const CajasPage = pantalla(() => import('../../pages/unidades/CajasPage.jsx'));
const EditarViajePage = pantalla(() => import('../../pages/viajes/EditarViajePage.jsx'));
const EstatusCajasPage = pantalla(() => import('../../pages/viajes/EstatusCajasPage.jsx'));
const EditarViajeCompletoPage = pantalla(() => import('../../pages/viajes/EditarViajeCompletoPage.jsx'));
const EditarViajeProximoPage = pantalla(() => import('../../pages/dispatch/EditarViajeProximoPage.jsx'));
const DieselPage = pantalla(() => import('../../pages/gastos/DieselPage.jsx'));
const DieselDeViajePage = pantalla(() => import('../../pages/gastos/DieselDeViajePage.jsx'));
const EditarDieselPage = pantalla(() => import('../../pages/gastos/EditarDieselPage.jsx'));
const GastosViajePage = pantalla(() => import('../../pages/gastos/GastosViajePage.jsx'));
const GastosDeViajePage = pantalla(() => import('../../pages/gastos/GastosDeViajePage.jsx'));
const EditarGastoPage = pantalla(() => import('../../pages/gastos/EditarGastoPage.jsx'));
const ExpenseManagerPage = pantalla(() => import('../../pages/gastos/ExpenseManagerPage.jsx'));
const InspeccionFinalPage = pantalla(() => import('../../pages/mantenimientos/InspeccionFinalPage.jsx'));
const MantenimientoPage = pantalla(() => import('../../pages/mantenimientos/MantenimientoPage.jsx'));
const EditarGastoGeneralPage = pantalla(() => import('../../pages/gastos/EditarGastoGeneralPage.jsx'));
const NuevaOrdenPage = pantalla(() => import('../../pages/mantenimientos/NuevaOrdenPage.jsx'));
const EditarOrdenPage = pantalla(() => import('../../pages/mantenimientos/EditarOrdenPage.jsx'));
const OrdenesServicioPage = pantalla(() => import('../../pages/mantenimientos/OrdenesServicioPage.jsx'));
const FinanzasPage = pantalla(() => import('../../pages/finanzas/FinanzasPage.jsx'));
const ResumenViajePage = pantalla(() => import('../../pages/viajes/ResumenViajePage.jsx'));
const ResiduosPage = pantalla(() => import('../../pages/finanzas/ResiduosPage.jsx'));
const AccesosPage = pantalla(() => import('../../pages/accesos/AccesosPage.jsx'));
const ReportsPage = pantalla(() => import('../../pages/reports/ReportsPage.jsx'));
const TrackingPage = pantalla(() => import('../../pages/tracking/TrackingPage.jsx'));
const MargenPage = pantalla(() => import('../../pages/finanzas/MargenPage.jsx'));
const PagosConductoresPage = pantalla(() => import('../../pages/finanzas/PagosConductoresPage.jsx'));
const TarifasConductorPage = pantalla(() => import('../../pages/finanzas/TarifasConductorPage.jsx'));
const TicketPagoPage = pantalla(() => import('../../pages/finanzas/TicketPagoPage.jsx'));
const AutonomiaPage = pantalla(() => import('../../pages/mantenimientos/AutonomiaPage.jsx'));
const TableroCombustiblePage = pantalla(() => import('../../pages/unidades/TableroCombustiblePage.jsx'));
const AfinacionesPage = pantalla(() => import('../../pages/mantenimientos/AfinacionesPage.jsx'));
const AfinacionesHistorialPage = pantalla(() => import('../../pages/mantenimientos/AfinacionesHistorialPage.jsx'));
const LlantasPage = pantalla(() => import('../../pages/mantenimientos/LlantasPage.jsx'));
const CrearViajePage = pantalla(() => import('../../pages/dispatch/CrearViajePage.jsx'));
const SafetyPage = pantalla(() => import('../../pages/safety/SafetyPage.jsx'));
const IftaPage = pantalla(() => import('../../pages/safety/IftaPage.jsx'));
const NominaPage = pantalla(() => import('../../pages/nomina/NominaPage.jsx'));
const NotificacionesManagerPage = pantalla(() => import('../../pages/notificaciones/NotificacionesManagerPage.jsx'));
const BitacoraPage = pantalla(() => import('../../pages/bitacora/BitacoraPage.jsx'));
const EncuestasPage = pantalla(() => import('../../pages/encuestas/EncuestasPage.jsx'));
const KpisPage = pantalla(() => import('../../pages/kpis/KpisPage.jsx'));
const PerfilPage = pantalla(() => import('../../pages/perfil/PerfilPage.jsx'));
const PersonalPage = pantalla(() => import('../../pages/nomina/PersonalPage.jsx'));
const DetallePagoPage = pantalla(() => import('../../pages/nomina/DetallePagoPage.jsx'));
const ReparacionesRutaPage = pantalla(() => import('../../pages/mantenimientos/ReparacionesRutaPage.jsx'));
const CotizadorPage = pantalla(() => import('../../pages/viajes/CotizadorPage.jsx'));
const DocumentosPage = pantalla(() => import('../../pages/documentos/DocumentosPage.jsx'));
const InspeccionesPage = pantalla(() => import('../../pages/mantenimientos/InspeccionesPage.jsx'));

/**
 * Las rutas de la aplicación y quién puede entrar a cada una.
 *
 * Cada pantalla se carga la primera vez que se abre: juntas pesan 3 MB y traerlas
 * todas al arrancar hacía esperar a quien solo iba a ver Inicio. La de acceso sí va
 * incluida, porque es la primera que se ve. Mientras llega una, `DashboardLayout`
 * pinta el hueco y el menú sigue respondiendo.
 *
 * @returns {object} Las rutas.
 */
const Rutas = () => {
  const { user } = useAuthStore();

  return (
    <Routes>
      {!user ? (
        <>
          <Route path="*" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
        </>
      ) : (
        <Route path="/" element={<DashboardLayout />}> 
          <Route index element={<Navigate to="/home" replace />} /> 
          <Route path="/home" element={<InicioPage />} />
          <Route path="/admin-drivers" element={<ConductoresPage />} />
          <Route path="/admin-trucks" element={<CamionesPage />} />
          <Route path="/admin-trailers" element={<CajasPage />} />
          <Route path="/admin-trips" element={<AdminViajesPage />} />
          <Route path="/estatus-cajas" element={<EstatusCajasPage />} />
          <Route path="/notifications-manager" element={<NotificacionesManagerPage />} />
          <Route path="/bitacora" element={<BitacoraPage />} />
          <Route path="/encuestas" element={<EncuestasPage />} />
          <Route path="/kpis" element={<KpisPage />} />
          <Route path="/perfil" element={<PerfilPage />} />
          <Route path="/admin-diesel" element={<DieselPage />} />
          <Route path="/detalle-diesel/:tripId" element={<DieselDeViajePage />} />
          <Route path="/editor-diesel/:id/:trip_id" element={<EditarDieselPage />} />
          <Route path="/admin-gastos" element={<GastosViajePage />} />
          <Route path="/detalle-gastos/:tripId" element={<GastosDeViajePage />} />
          <Route path="/editor-gastos/:id/:trip_id" element={<EditarGastoPage />} />
          <Route path="/admin-gastos-generales" element={<ExpenseManagerPage />} />
          <Route path="/edit-trip/:tripId" element={<EditarViajePage />} />
          <Route path="/edit-trip-complete/:tripId" element={<EditarViajeCompletoPage />} />
          <Route path="/edit-trip-upcoming/:tripId" element={<EditarViajeProximoPage />} />
          <Route path="/Inspeccion-final" element={<InspeccionFinalPage />} />
          <Route path="/mantenimiento" element={<MantenimientoPage />} />
          <Route path="/edit-expense/:id_gasto" element={<EditarGastoGeneralPage />} />
          <Route path="/view-inventory" element={<OrdenesServicioPage />} />
          <Route path="/new-service-order" element={<NuevaOrdenPage />} />
          <Route path="/admin-service-order" element={<OrdenesServicioPage />} />
          <Route path="/editar-orden/:orderId" element={<EditarOrdenPage />} />
          <Route path="/finanzas" element={<FinanzasPage />} />
          <Route path="/ResumenTrip/:tripId" element={<ResumenViajePage />} />
          <Route path="/access-manager" element={<AccesosPage />} />
          <Route path="/ResiduoTrip" element={<ResiduosPage />} />  
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/safety" element={<SafetyPage />} />  
          <Route path="/Ifta" element={<IftaPage />} />  
          <Route path="/tracking" element={<TrackingPage />} />  
          <Route path="/margen" element={<MargenPage />} />  
          <Route path="/paymentDrivers" element ={<PagosConductoresPage />} />
          <Route path='/millasDriversTable' element ={<TarifasConductorPage/>} />
          <Route path='/ticketPayment/:trip_id' element ={<TicketPagoPage/>} />
          <Route path="/autonomia" element={<AutonomiaPage />} />
          <Route path="/afinaciones" element={<AfinacionesPage />} />
          <Route path="/registros-afinaciones" element={<AfinacionesHistorialPage />} />
          <Route path="/llantas" element={<LlantasPage />} />
          <Route path="/estatus-unidades" element={<TableroCombustiblePage />} />
          <Route path="/CrearViaje" element={<CrearViajePage />} />
          <Route path="/nomina" element={<NominaPage />} />
          <Route path="/personal" element={<PersonalPage />} />
          <Route path="/detalle-pago/:period_id" element={<DetallePagoPage />} />
          <Route path="/road-repairs" element={<ReparacionesRutaPage />} />
           <Route path="/cotizador" element={<CotizadorPage />} />

          <Route path="*" element={<Navigate to="/home" replace />} /> 
          <Route path="/ima-manager" element={<DocumentosPage />} />
          <Route path="/inspecciones" element={<InspeccionesPage />} />
        </Route>
      )}
    </Routes>
  );
};

/**
 * Devuelve el fallo a los `ErrorBoundary` de la aplicación. Sin esto, el enrutador lo
 * atrapa y enseña su propia pantalla, en inglés.
 *
 * @returns {void}
 */
const Relanzar = () => {
  throw useRouteError();
};

/**
 * El enrutador. Es de los que admiten detener una salida, que es lo que permite avisar
 * de cambios sin guardar (`useAvisoSinGuardar`).
 *
 * @returns {object} El componente renderizado.
 */
const AppRouter = () => {
  const { loading } = useAuthStore();
  const [enrutador] = useState(() => createHashRouter([{ path: '*', element: <Rutas />, errorElement: <Relanzar /> }]));

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg">
        <AnuncioCarga>Preparando tu sesión…</AnuncioCarga>
        <CircularProgress />
      </div>
    );
  }

  return <RouterProvider router={enrutador} />;
};

export default AppRouter;
