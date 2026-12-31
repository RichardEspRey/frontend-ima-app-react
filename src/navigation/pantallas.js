import { lazy } from 'react';

const cargadores = [];

const pantalla = (cargar) => {
  cargadores.push(cargar);
  return lazy(cargar);
};

const suelta = (cargar) => lazy(cargar);

export const TripAdmin = pantalla(() => import('../screens/Viajes/TripAdmin.jsx'));
export const EditTripForm = pantalla(() => import('../screens/EditTripForm.jsx'));
export const EditTripComplete = pantalla(() => import('../screens/EditTripComplete.jsx'));
export const EditTripUpcoming = pantalla(() => import('../screens/Dispatch/EditUpcoming.jsx'));
export const CrearViaje = pantalla(() => import('../screens/Dispatch/CrearViaje.jsx'));
export const EstatusCajas = pantalla(() => import('../screens/Viajes/EstatusCajas.jsx'));
export const AdminGastosGeneral = pantalla(() => import('../screens/Gastos/AdminGastos.jsx'));
export const ExpenseEdit = pantalla(() => import('../screens/Gastos/ExpenseEdit.jsx'));
export const DieselAdmin = pantalla(() => import('../screens/Gastos/DieselAdmin.jsx'));
export const DieselDetalle = pantalla(() => import('../screens/Gastos/DieselDetalle.jsx'));
export const DieselEditor = pantalla(() => import('../screens/Gastos/DieselEditor.jsx'));
export const GastosAdmin = pantalla(() => import('../screens/Gastos/GastosAdmin.jsx'));
export const GastosDetalle = pantalla(() => import('../screens/Gastos/GastosDetalle.jsx'));
export const GastosEditor = pantalla(() => import('../screens/Gastos/GastosEditor.jsx'));
export const Mantenimiento = pantalla(() => import('../screens/Mantenimientos/Mantenimiento.jsx'));
export const ServiceOrderScreen = pantalla(() => import('../screens/ServiceOrderScreen.jsx'));
export const ServiceOrderScreenEdit = pantalla(() => import('../screens/ServiceOrderScreenEdit.jsx'));
export const PaymentDrivers = pantalla(() => import('../screens/Finanzas/PaymentDrivers.jsx'));
export const TicketPayment = pantalla(() => import('../screens/Finanzas/TicketPayment.jsx'));
export const MillasDriversTable = pantalla(() => import('../screens/Finanzas/MillasDriversTable.jsx'));
export const Finanzas = pantalla(() => import('../screens/Finanzas.jsx'));
export const MargenScreen = pantalla(() => import('../screens/MargenScreen.jsx'));
export const Nomina = pantalla(() => import('../screens/Nomina/Nomina.jsx'));
export const PersonalAdmin = pantalla(() => import('../screens/Nomina/PersonalAdmin.jsx'));
export const DetallePago = pantalla(() => import('../screens/Nomina/DetallePago.jsx'));
export const DriverAdmin = pantalla(() => import('../screens/DriverAdmin.jsx'));
export const TruckAdmin = pantalla(() => import('../screens/TruckAdmin.jsx'));
export const TrailerAdmin = pantalla(() => import('../screens/TrailerAdmin.jsx'));
export const ImaManager = pantalla(() => import('../screens/IMAManager.jsx'));
export const Safety = pantalla(() => import('../screens/Safety/Safety.jsx'));
export const Ifta = pantalla(() => import('../screens/Safety/IFTA.jsx'));
export const Afinaciones = pantalla(() => import('../screens/Afinaciones.jsx'));
export const AfinacionesHistory = pantalla(() => import('../screens/AfinacionesHistory.jsx'));
export const Llantas = pantalla(() => import('../screens/Mantenimientos/Llantas.jsx'));
export const Autonomia = pantalla(() => import('../screens/Autonomia.jsx'));
export const ResumenTrip = pantalla(() => import('../screens/ResumenTrip.jsx'));
export const Reports = pantalla(() => import('../screens/Reports.jsx'));
export const Tracking = pantalla(() => import('../screens/Mapas/Tracking.jsx'));
export const Cotizador = pantalla(() => import('../screens/Viajes/Cotizacion.jsx'));
export const Encuestas = pantalla(() => import('../screens/Encuestas.jsx'));
export const Bitacora = pantalla(() => import('../screens/Bitacora.jsx'));
export const KpisManager = pantalla(() => import('../screens/KpisManager.jsx'));
export const AccessManager = pantalla(() => import('../screens/AccessManager.jsx'));
export const NotificationsManager = pantalla(() => import('../screens/NotificationsManager.jsx'));
export const Perfil = pantalla(() => import('../screens/Perfil.jsx'));

export const DriverScreen = suelta(() => import('../screens/DriverScreen.jsx'));
export const DriverEditor = suelta(() => import('../screens/DriverEditor.jsx'));
export const TruckScreen = suelta(() => import('../screens/TruckScreen.jsx'));
export const TrucksEditor = suelta(() => import('../screens/TrucksEditor.jsx'));
export const TrailerScreen = suelta(() => import('../screens/TrailerScreen.jsx'));
export const TrailerEdit = suelta(() => import('../screens/TrailerEdit.jsx'));
export const TripScreen = suelta(() => import('../screens/Viajes/TripsScreen.jsx'));
export const TripScreenNew = suelta(() => import('../screens/Viajes/TripsScreenNew.jsx'));
export const ImaScreen = suelta(() => import('../screens/ImaScreen.jsx'));
export const ImaAdmin = suelta(() => import('../screens/ImaAdmin.jsx'));
export const InspeccionFinal = suelta(() => import('../screens/Mantenimientos/Inspeccion_final.jsx'));
export const StockAdmin = suelta(() => import('../screens/StockAdmin.jsx'));
export const AdminOrdenesServicio = suelta(() => import('../screens/Mantenimientos/AdminOrdenesServicio.jsx'));
export const ResiduoTrip = suelta(() => import('../screens/Finanzas/ResiduosTrips.jsx'));
export const EstatusUnidades = suelta(() => import('../screens/EstatusUnidades.jsx'));
export const RoadRepairsAdmin = suelta(() => import('../screens/RoadRepairsAdmin.jsx'));
export const InspectionsAdmin = suelta(() => import('../screens/InspectionsAdmin.jsx'));

const alDescansar = window.requestIdleCallback ?? ((hacer) => setTimeout(hacer, 200));

let precargado = false;

export const precargarPantallas = () => {
  if (precargado) return;
  precargado = true;
  const pendientes = [...cargadores];
  const siguiente = () => {
    const cargar = pendientes.shift();
    if (cargar) cargar().catch(() => {}).finally(() => alDescansar(siguiente));
  };
  alDescansar(siguiente);
};
