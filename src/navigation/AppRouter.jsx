import React from 'react';
import { createHashRouter, RouterProvider, Routes, Route, Navigate, useRouteError } from 'react-router-dom';

import { useAuthStore } from '../store/useAuthStore'; 

import { Provider } from 'react-redux';
import store from '../redux/store';

import LoginScreen from '../screens/Login/Login.jsx';
import DashboardLayout from '../layouts/DashboardLayout';
import { Welcome } from '../screens/Welcome.jsx';
import * as Pantalla from './pantallas';

const Rutas = () => {
  const { user } = useAuthStore();

  return (
    <Routes>
      {!user ? (
        <>
          <Route path="*" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginScreen />} />
        </>
      ) : (
        <Route path="/" element={<DashboardLayout />}> 
          <Route index element={<Navigate to="/home" replace />} /> 
          <Route path="/home" element={<Welcome/>} />
          <Route path="/drivers" element={<Pantalla.DriverScreen />} />
          <Route path="/admin-drivers" element={<Pantalla.DriverAdmin />} />
          <Route path="/editor-drivers/:id" element={<Pantalla.DriverEditor />} />
          <Route path="/trucks" element={<Pantalla.TruckScreen />} />
          <Route path="/admin-trucks" element={<Pantalla.TruckAdmin />} />
          <Route path="/editor-trucks/:id" element={<Pantalla.TrucksEditor />} /> 
          <Route path="/trailers" element={<Pantalla.TrailerScreen />} />
          <Route path="/admin-trailers" element={<Pantalla.TrailerAdmin />} />
          <Route path="/editor-trailers/:id" element={<Pantalla.TrailerEdit />} /> 
          <Route path="/trips" element={<Pantalla.TripScreen />} />
          <Route path="/trips-new" element={<Pantalla.TripScreenNew />} />
          <Route path="/admin-trips" element={<Pantalla.TripAdmin />} />
          <Route path="/admin-diesel" element={<Pantalla.DieselAdmin />} />
          <Route path="/detalle-diesel/:tripId" element={<Pantalla.DieselDetalle />} />
          <Route path="/editor-diesel/:id/:trip_id" element={<Pantalla.DieselEditor />} />
          <Route path="/admin-gastos" element={<Pantalla.GastosAdmin />} />
          <Route path="/detalle-gastos/:tripId" element={<Pantalla.GastosDetalle />} />
          <Route path="/editor-gastos/:id/:trip_id" element={<Pantalla.GastosEditor />} />
          <Route path="/admin-gastos-generales" element={<Pantalla.AdminGastosGeneral />} />
          <Route path="/edit-trip/:tripId" element={<Pantalla.EditTripForm />} />
          <Route path="/edit-trip-complete/:tripId" element={<Pantalla.EditTripComplete />} />
          <Route path="/estatus-cajas" element={<Pantalla.EstatusCajas />} />
          <Route path="/edit-trip-upcoming/:tripId" element={<Pantalla.EditTripUpcoming />} />
          <Route path="/edit-trailer/:trailerId" element={<Pantalla.TrailerEdit />} />
          <Route path="/ImaAdmin" element={<Pantalla.ImaAdmin />} />
          <Route path="/ImaScreen" element={<Pantalla.ImaScreen />} />
          <Route path="/Inspeccion-final" element={<Pantalla.InspeccionFinal />} />
          <Route path="/mantenimiento" element={<Pantalla.Mantenimiento />} />
          <Route path="/edit-expense/:id_gasto" element={<Pantalla.ExpenseEdit />} />
          <Route path="/view-inventory" element={<Pantalla.StockAdmin />} />
          <Route path="/new-service-order" element={<Pantalla.ServiceOrderScreen />} />
          <Route path="/admin-service-order" element={<Pantalla.AdminOrdenesServicio />} />
          <Route path="/editar-orden/:orderId" element={<Pantalla.ServiceOrderScreenEdit />} />
          <Route path="/finanzas" element={<Pantalla.Finanzas />} />
          <Route path="/ResumenTrip/:tripId" element={<Pantalla.ResumenTrip />} />
          <Route path="/access-manager" element={<Pantalla.AccessManager />} />
          <Route path="/notifications-manager" element={<Pantalla.NotificationsManager />} />
          <Route path="/bitacora" element={<Pantalla.Bitacora />} />
          <Route path="/encuestas" element={<Pantalla.Encuestas />} />
          <Route path="/kpis" element={<Pantalla.KpisManager />} />
          <Route path="/perfil" element={<Pantalla.Perfil />} />
          <Route path="/ResiduoTrip" element={<Pantalla.ResiduoTrip />} />  
          <Route path="/reports" element={<Pantalla.Reports />} />
          <Route path="/safety" element={<Pantalla.Safety />} />  
          <Route path="/Ifta" element={<Pantalla.Ifta />} />  
          <Route path="/tracking" element={<Pantalla.Tracking />} />  
          <Route path="/margen" element={<Pantalla.MargenScreen />} />  
          <Route path="/paymentDrivers" element={<Pantalla.PaymentDrivers />} />
          <Route path='/millasDriversTable' element={<Pantalla.MillasDriversTable />} />
          <Route path='/ticketPayment/:trip_id' element={<Pantalla.TicketPayment />} />
          <Route path="/autonomia" element={<Pantalla.Autonomia />} />
          <Route path="/afinaciones" element={<Pantalla.Afinaciones />} />
          <Route path="/registros-afinaciones" element={<Pantalla.AfinacionesHistory />} />
          <Route path="/llantas" element={<Pantalla.Llantas />} />
          <Route path="/estatus-unidades" element={<Pantalla.EstatusUnidades />} />
          <Route path="/CrearViaje" element={<Pantalla.CrearViaje />} />
          <Route path="/nomina" element={<Pantalla.Nomina />} />
          <Route path="/personal" element={<Pantalla.PersonalAdmin />} />
          <Route path="/detalle-pago/:period_id" element={<Pantalla.DetallePago />} />
          <Route path="/road-repairs" element={<Pantalla.RoadRepairsAdmin />} />
           <Route path="/cotizador" element={<Pantalla.Cotizador />} />
          <Route path="*" element={<Navigate to="/home" replace />} /> 
          <Route path="/ima-manager" element={<Pantalla.ImaManager />} />
          <Route path="/inspecciones" element={<Pantalla.InspectionsAdmin />} />
        </Route>
      )}
    </Routes>
  );
};

const Relanzar = () => { throw useRouteError(); };

const enrutador = createHashRouter([{ path: '*', element: <Rutas />, errorElement: <Relanzar /> }]);

const AppRouter = () => {
  const { loading } = useAuthStore();

  if (loading) return null;

  return (
    <Provider store={store}>
      <RouterProvider router={enrutador} />
    </Provider>
  );
};

export default AppRouter;