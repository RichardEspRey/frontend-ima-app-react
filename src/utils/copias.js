const BASE = 'ima-copias';
const ALMACEN = 'copias';
const DIA_MS = 24 * 60 * 60 * 1000;
const VIGENCIA_MS = 7 * DIA_MS;
const MAXIMO = 400;
const TEXTO_MAXIMO = 6 * 1024 * 1024;
const REPETIR_IGUAL_MS = 5 * 60 * 1000;

const LECTURAS = {
  'IFTA.php': ['get_ifta_states', 'get_ifta_totals_by_state', 'get_ifta_trips', 'get_ifta_trips_by_state', 'periodos'],
  'IMA_Docs.php': ['getAll', 'getStatus'],
  'IMA_Docsv2.php': ['getAll'],
  'Notifications.php': ['getAll', 'getEstadoAvisos', 'getMisCategorias', 'getComentariosViaje', 'getViajesSinDiesel'],
  'Programacion_viajes.php': ['getAll', 'dashboard'],
  'Tracking.php': ['get_dashboard'],
  'afinaciones.php': ['get_history', 'get_maintenance_status'],
  'autonomia.php': ['get_truck_autonomy'],
  'caja_externa.php': ['getCajasExternasActivas'],
  'cajas.php': ['getCajasActivas', 'getCajasActivasComplete', 'getTrailerEdit'],
  'cajas_estatus.php': ['getEstatusCajas'],
  'cajas_v2.php': ['getInitData'],
  'companies.php': ['getCompanies'],
  'drivers.php': ['getDriversActivos', 'getDriversActivosComplete', 'getDriverEdit'],
  'drivers_v2.php': ['getInitData'],
  'estatus_unidades.php': ['get_dashboard'],
  'features.php': ['get_user_features'],
  'formularios.php': ['All_CL_Final', 'getAll_diesel', 'get_diesel', 'get_registers_diesel', 'getTickets'],
  'inspecciones.php': ['getAll', 'get_descriptions', 'get_trips', 'get_trucks'],
  'inventory.php': ['getFullInventoryList'],
  'mtto.php': ['getInspecciones', 'getPendientes', 'getPuntos', 'getOrden', 'getOrigenesServicio', 'getSinFallas', 'getSinInspeccion'],
  'new_trips.php': ['getById', 'getTripRoute'],
  'new_tripsv2.php': ['getPaginated', 'get_origenes', 'get_transnational_trips'],
  'roadside_repairs.php': ['getAll', 'get_trips', 'get_trucks'],
  'safety.php': ['get_safety_trips'],
  'save_expense.php': ['getAllGastos', 'getGastoById', 'getAllInventoryItems', 'getAllSubcategories', 'getCategories', 'getExpenseTypes'],
  'service_order.php': ['getAllOrdersWithDetails', 'getOrderById', 'getRepairTypes', 'getTrucks'],
  'teams.php': ['get_teams'],
  'trips.php': ['trip_summary'],
  'trucks.php': ['getTrucksActivos', 'getTrucksActivosComplete', 'getTruckEdit'],
  'trucks_v2.php': ['getInitData'],
  'warehouses.php': ['getWarehouses'],
};

const camposDe = (cuerpo) => {
  if (typeof FormData !== 'undefined' && cuerpo instanceof FormData) return [...cuerpo.entries()];
  if (cuerpo instanceof URLSearchParams) return [...cuerpo.entries()];
  if (typeof cuerpo === 'string' && /(^|&)op=/.test(cuerpo)) return [...new URLSearchParams(cuerpo).entries()];
  return null;
};

export const llaveDeCopia = (url, cuerpo, usuario) => {
  const campos = camposDe(cuerpo);
  if (!campos || campos.some(([, valor]) => typeof valor !== 'string')) return null;
  const archivo = String(url).split('?')[0].split('/').pop();
  const op = campos.find(([clave]) => clave === 'op')?.[1];
  if (!LECTURAS[archivo]?.includes(op)) return null;
  const propios = campos.filter(([clave]) => clave !== '_usuario' && clave !== '_app').map((par) => par.join('=')).sort();
  return JSON.stringify([usuario ?? '', archivo, ...propios]);
};

export const valeComoCopia = (texto) =>
  texto.length <= TEXTO_MAXIMO && /^\s*[[{]/.test(texto) && !/"status"\s*:\s*"(error|fail)"/.test(texto.slice(0, 300));

let abierta = null;
const recientes = new Map();

const pedir = (peticion) => new Promise((resolver, rechazar) => {
  peticion.onsuccess = () => resolver(peticion.result);
  peticion.onerror = () => rechazar(peticion.error);
});

const abrir = () => {
  if (abierta) return abierta;
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('Sin almacenamiento'));
  const peticion = indexedDB.open(BASE, 1);
  peticion.onupgradeneeded = () => {
    peticion.result.createObjectStore(ALMACEN, { keyPath: 'llave' }).createIndex('fecha', 'fecha');
  };
  abierta = pedir(peticion);
  abierta.catch(() => { abierta = null; });
  return abierta;
};

const almacen = async (modo) => (await abrir()).transaction(ALMACEN, modo).objectStore(ALMACEN);

export const guardarCopia = async (llave, texto, ahora = Date.now()) => {
  const previa = recientes.get(llave);
  if (previa && previa.texto === texto && ahora - previa.fecha < REPETIR_IGUAL_MS) return;
  if (!valeComoCopia(texto)) return;
  try {
    await pedir((await almacen('readwrite')).put({ llave, texto, fecha: ahora }));
    if (texto.length < 200000) recientes.set(llave, { texto, fecha: ahora });
  } catch (error) {
    console.warn('No se guardó la copia para ver sin conexión:', error);
  }
};

export const leerCopia = async (llave, ahora = Date.now()) => {
  try {
    const copia = await pedir((await almacen('readonly')).get(llave));
    return copia && ahora - copia.fecha <= VIGENCIA_MS ? copia : null;
  } catch {
    return null;
  }
};

export const borrarCopias = async () => {
  recientes.clear();
  try {
    await pedir((await almacen('readwrite')).clear());
  } catch {
    return;
  }
};

export const depurarCopias = async (ahora = Date.now()) => {
  try {
    const tienda = await almacen('readwrite');
    const llaves = await pedir(tienda.index('fecha').getAllKeys());
    const vencidas = new Set(await pedir(tienda.index('fecha').getAllKeys(IDBKeyRange.upperBound(ahora - VIGENCIA_MS))));
    llaves.slice(0, Math.max(0, llaves.length - MAXIMO)).forEach((llave) => vencidas.add(llave));
    vencidas.forEach((llave) => tienda.delete(llave));
  } catch {
    return;
  }
};
