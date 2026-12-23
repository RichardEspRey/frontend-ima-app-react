import React, { lazy } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import { useAuthStore } from '../../entities/session'; 
import { AnuncioCarga } from '../../shared/ui';
import { CircularProgress } from '../../shared/ui/piezas';
import LoginPage from '../../pages/login/LoginPage.jsx';
import DashboardLayout from '../layout/DashboardLayout';

const InicioPage = lazy(() => import('../../pages/inicio/InicioPage.jsx').then((modulo) => ({ default: modulo.InicioPage })));
const ConductoresPage = lazy(() => import('../../pages/unidades/ConductoresPage.jsx'));
const AdminViajesPage = lazy(() => import('../../pages/viajes/AdminViajesPage.jsx'));
const CamionesPage = lazy(() => import('../../pages/unidades/CamionesPage.jsx'));
const CajasPage = lazy(() => import('../../pages/unidades/CajasPage.jsx'));
const EditarViajePage = lazy(() => import('../../pages/viajes/EditarViajePage.jsx'));
const EstatusCajasPage = lazy(() => import('../../pages/viajes/EstatusCajasPage.jsx'));
const EditarViajeCompletoPage = lazy(() => import('../../pages/viajes/EditarViajeCompletoPage.jsx'));
const EditarViajeProximoPage = lazy(() => import('../../pages/dispatch/EditarViajeProximoPage.jsx'));
const DieselPage = lazy(() => import('../../pages/gastos/DieselPage.jsx'));
const DieselDeViajePage = lazy(() => import('../../pages/gastos/DieselDeViajePage.jsx'));
const EditarDieselPage = lazy(() => import('../../pages/gastos/EditarDieselPage.jsx'));
const GastosViajePage = lazy(() => import('../../pages/gastos/GastosViajePage.jsx'));
const GastosDeViajePage = lazy(() => import('../../pages/gastos/GastosDeViajePage.jsx'));
const EditarGastoPage = lazy(() => import('../../pages/gastos/EditarGastoPage.jsx'));
const ExpenseManagerPage = lazy(() => import('../../pages/gastos/ExpenseManagerPage.jsx'));
const InspeccionFinalPage = lazy(() => import('../../pages/mantenimientos/InspeccionFinalPage.jsx'));
const MantenimientoPage = lazy(() => import('../../pages/mantenimientos/MantenimientoPage.jsx'));
const EditarGastoGeneralPage = lazy(() => import('../../pages/gastos/EditarGastoGeneralPage.jsx'));
const NuevaOrdenPage = lazy(() => import('../../pages/mantenimientos/NuevaOrdenPage.jsx'));
const EditarOrdenPage = lazy(() => import('../../pages/mantenimientos/EditarOrdenPage.jsx'));
const OrdenesServicioPage = lazy(() => import('../../pages/mantenimientos/OrdenesServicioPage.jsx'));
const FinanzasPage = lazy(() => import('../../pages/finanzas/FinanzasPage.jsx'));
const ResumenViajePage = lazy(() => import('../../pages/viajes/ResumenViajePage.jsx'));
const ResiduosPage = lazy(() => import('../../pages/finanzas/ResiduosPage.jsx'));
const AccesosPage = lazy(() => import('../../pages/accesos/AccesosPage.jsx'));
const ReportsPage = lazy(() => import('../../pages/reports/ReportsPage.jsx'));
const TrackingPage = lazy(() => import('../../pages/tracking/TrackingPage.jsx'));
const MargenPage = lazy(() => import('../../pages/finanzas/MargenPage.jsx'));
const PagosConductoresPage = lazy(() => import('../../pages/finanzas/PagosConductoresPage.jsx'));
const TarifasConductorPage = lazy(() => import('../../pages/finanzas/TarifasConductorPage.jsx'));
const TicketPagoPage = lazy(() => import('../../pages/finanzas/TicketPagoPage.jsx'));
const AutonomiaPage = lazy(() => import('../../pages/mantenimientos/AutonomiaPage.jsx'));
const TableroCombustiblePage = lazy(() => import('../../pages/unidades/TableroCombustiblePage.jsx'));
const AfinacionesPage = lazy(() => import('../../pages/mantenimientos/AfinacionesPage.jsx'));
const AfinacionesHistorialPage = lazy(() => import('../../pages/mantenimientos/AfinacionesHistorialPage.jsx'));
const CrearViajePage = lazy(() => import('../../pages/dispatch/CrearViajePage.jsx'));
const SafetyPage = lazy(() => import('../../pages/safety/SafetyPage.jsx'));
const IftaPage = lazy(() => import('../../pages/safety/IftaPage.jsx'));
const NominaPage = lazy(() => import('../../pages/nomina/NominaPage.jsx'));
const NotificacionesManagerPage = lazy(() => import('../../pages/notificaciones/NotificacionesManagerPage.jsx'));
const BitacoraPage = lazy(() => import('../../pages/bitacora/BitacoraPage.jsx'));
const EncuestasPage = lazy(() => import('../../pages/encuestas/EncuestasPage.jsx'));
const KpisPage = lazy(() => import('../../pages/kpis/KpisPage.jsx'));
const PerfilPage = lazy(() => import('../../pages/perfil/PerfilPage.jsx'));
const PersonalPage = lazy(() => import('../../pages/nomina/PersonalPage.jsx'));
const DetallePagoPage = lazy(() => import('../../pages/nomina/DetallePagoPage.jsx'));
const ReparacionesRutaPage = lazy(() => import('../../pages/mantenimientos/ReparacionesRutaPage.jsx'));
const CotizadorPage = lazy(() => import('../../pages/viajes/CotizadorPage.jsx'));
const DocumentosPage = lazy(() => import('../../pages/documentos/DocumentosPage.jsx'));
const InspeccionesPage = lazy(() => import('../../pages/mantenimientos/InspeccionesPage.jsx'));

/**
 * Las rutas de la aplicación y quién puede entrar a cada una.
 *
 * Cada pantalla se carga la primera vez que se abre: juntas pesan 3 MB y traerlas
 * todas al arrancar hacía esperar a quien solo iba a ver Inicio. La de acceso sí va
 * incluida, porque es la primera que se ve. Mientras llega una, `DashboardLayout`
 * pinta el hueco y el menú sigue respondiendo.
 *
 * @returns {object} El componente renderizado.
 */
const AppRouter = () => {
  const { user, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg">
        <AnuncioCarga>Preparando tu sesión…</AnuncioCarga>
        <CircularProgress />
      </div>
    );
  }

  return (
    <Router>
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
    </Router>
  );
};

export default AppRouter;
