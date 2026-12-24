import { FILTROS_VACIOS, useViajesFiltrosStore } from '../store/useViajesFiltrosStore';
import { useAuthStore } from '../store/useAuthStore';
import { esCancelacion, esFaltaDeConexion } from '../utils/errores';
import { sondear } from '../utils/sondeo';
import { camposDeLista } from './viajes';

const API = import.meta.env.VITE_API_HOST;
const ESPERA_LECTURA_MS = 20 * 1000;
const PRIMERA_VEZ_MS = 15 * 1000;
const REVISAR_MS = 5 * 60 * 1000;
const VIGENCIA_MS = 30 * 60 * 1000;
const PAGINAS_MAXIMAS = 8;

export const PESTANAS_ACTIVAS = [
  { id: 2, permiso: 'viajes_tab_en_ruta' },
  { id: 1, permiso: 'viajes_tab_despacho' },
  { id: 0, permiso: 'viajes_tab_upcoming' },
];

const LISTAS_DEL_FORMULARIO = [
  ['drivers.php', 'getDriversActivosComplete'],
  ['trucks.php', 'getTrucksActivos'],
  ['trucks.php', 'getTrucksActivosComplete'],
  ['cajas.php', 'getCajasActivas'],
  ['cajas.php', 'getCajasActivasComplete'],
  ['caja_externa.php', 'getCajasExternasActivas'],
  ['companies.php', 'getCompanies'],
  ['warehouses.php', 'getWarehouses'],
  ['new_tripsv2.php', 'get_origenes'],
];

const leerDelServidor = async (archivo, campos, signal) => {
  const cuerpo = new FormData();
  Object.entries(campos).forEach(([clave, valor]) => cuerpo.append(clave, valor));
  const respuesta = await fetch(`${API}/${archivo}`, {
    method: 'POST',
    body: cuerpo,
    sinCopia: true,
    signal: AbortSignal.any([signal, AbortSignal.timeout(ESPERA_LECTURA_MS)]),
  });
  return respuesta.json();
};

export const descargarViajesActivos = async ({ usuario, permisos, porPagina, signal, leer = leerDelServidor }) => {
  const pestanas = PESTANAS_ACTIVAS.filter(({ permiso }) => permisos?.[permiso] === true);
  if (pestanas.length === 0) return 0;

  const intentar = async (archivo, campos) => {
    signal.throwIfAborted();
    try {
      return await leer(archivo, campos, signal);
    } catch (error) {
      if (signal.aborted || esCancelacion(error) || esFaltaDeConexion(error)) throw error;
      return null;
    }
  };

  const ids = new Set();
  for (const { id } of pestanas) {
    for (let pagina = 0; pagina < PAGINAS_MAXIMAS; pagina += 1) {
      const campos = camposDeLista({ ...FILTROS_VACIOS, tabValue: id, page: pagina, rowsPerPage: porPagina }, usuario);
      const lista = await intentar('new_tripsv2.php', campos);
      const viajes = lista?.trips ?? [];
      viajes.forEach((viaje) => ids.add(String(viaje.trip_id)));
      if (viajes.length === 0 || (pagina + 1) * porPagina >= Number(lista.total ?? 0)) break;
    }
  }
  if (ids.size === 0) return 0;

  for (const [archivo, op] of LISTAS_DEL_FORMULARIO) await intentar(archivo, { op });
  for (const tripId of ids) await intentar('new_trips.php', { op: 'getById', trip_id: tripId });
  return ids.size;
};

export const mantenerViajesSinConexion = () => {
  const control = new AbortController();
  let ultima = 0;
  let detener = () => {};

  const descargar = async () => {
    if (Date.now() - ultima < VIGENCIA_MS) return;
    const { user: usuario, userPermissions: permisos } = useAuthStore.getState();
    if (!usuario?.id) return;
    try {
      await descargarViajesActivos({
        usuario, permisos, signal: control.signal, porPagina: useViajesFiltrosStore.getState().rowsPerPage,
      });
      ultima = Date.now();
    } catch (error) {
      if (!control.signal.aborted) console.warn('No se completó la descarga de viajes para usarlos sin conexión:', error);
    }
  };

  const reloj = setTimeout(() => { detener = sondear(descargar, { visibleMs: REVISAR_MS }); }, PRIMERA_VEZ_MS);
  return () => {
    clearTimeout(reloj);
    detener();
    control.abort();
  };
};
