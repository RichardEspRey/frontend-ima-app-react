import { seguirSubida } from '../utils/avanceDeSubida';
import { comprobarGuardado } from '../utils/comprobarGuardado';
import { esFaltaDeConexion } from '../utils/errores';
import { viajeParaGuardar } from '../utils/viajeFormulario';

const API = import.meta.env.VITE_API_HOST;
const ESPERA_LECTURA_MS = 20000;
const ESPERA_GUARDADO_MS = 5 * 60 * 1000;

export const camposDeLista = ({ tabValue, page, rowsPerPage, ...filtros }, usuario) => ({
  op: 'getPaginated',
  page,
  limit: rowsPerPage,
  tabValue,
  filterTrip: filtros.filterTrip,
  filterDriver: filtros.filterDriver,
  filterTruck: filtros.filterTruck,
  filterTrailer: filtros.filterTrailer,
  filterCompany: filtros.filterCompany,
  filterOrigin: filtros.filterOrigin,
  filterDestination: filtros.filterDestination,
  filterDirection: filtros.filterDirection,
  filterCI: filtros.filterCI,
  ...(usuario?.id ? { user_id: usuario.id } : {}),
  ...(usuario?.tipo_usuario ? { user_type: usuario.tipo_usuario } : {}),
});

export const obtenerViaje = async (tripId, { reciente = false } = {}) => {
  const cuerpo = new FormData();
  cuerpo.append('op', 'getById');
  cuerpo.append('trip_id', tripId);
  const respuesta = await fetch(`${API}/new_trips.php`, {
    method: 'POST',
    body: cuerpo,
    ...(reciente ? { sinCopia: true, signal: AbortSignal.timeout(ESPERA_LECTURA_MS) } : {}),
  });
  const datos = await respuesta.json();
  if (!respuesta.ok || datos.status !== 'success' || !datos.trip) throw new Error(datos.message || 'No se pudo cargar el viaje');
  return datos;
};

export const guardarInvoices = async (tripId, invoices) => {
  const cuerpo = new FormData();
  cuerpo.append('op', 'update_invoices');
  cuerpo.append('trip_id', tripId);
  cuerpo.append('invoices', JSON.stringify(invoices));
  return comprobarGuardado(await fetch(`${API}/update_invoices.php`, { method: 'POST', body: cuerpo }));
};

export const guardarViaje = async ({ op, tripId, datos, etapas, eliminadas, alSubir }) => {
  const cuerpo = viajeParaGuardar({ op, tripId, datos, etapas, eliminadas });
  const respuesta = await fetch(`${API}/new_trips.php`, {
    method: 'POST',
    body: cuerpo,
    signal: AbortSignal.timeout(ESPERA_GUARDADO_MS),
    ...seguirSubida(cuerpo, alSubir),
  });
  const resultado = await respuesta.json();
  if (resultado.status !== 'success') throw new Error(resultado.message);

  const invoices = etapas.map(({ stage_number, invoice_number }) => ({ stage_number, invoice_number }));
  try {
    await guardarInvoices(tripId, invoices);
    return { mensaje: resultado.message, invoicesPendientes: null, sinRed: false };
  } catch (error) {
    console.warn('Error guardando invoices:', error);
    return { mensaje: resultado.message, invoicesPendientes: invoices, sinRed: esFaltaDeConexion(error) };
  }
};
