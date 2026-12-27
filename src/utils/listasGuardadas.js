export const RECIENTE_MS = 30 * 1000;
export const VIGENCIA_LISTA_MS = 15 * 60 * 1000;
const MAXIMO = 40;

const ARCHIVOS_SIN_EFECTO = new Set(['Notifications.php', 'features.php', 'Auth.php']);
const LECTURAS_SIN_GET = new Set([
  'all_cl_final', 'all_finanzas', 'all_paymentdrivers', 'calificaciones', 'catalogo', 'dashboard', 'detalle',
  'galones_ifta', 'galones_ifta_detalle', 'historial', 'listar', 'margin', 'mias', 'millas_unidades', 'mios',
  'obtener_todas', 'pendientes', 'pendientes_ids', 'perfil', 'periodos', 'reporte_total', 'residuo_trip',
  'respondidas', 'suscriptores', 'tickets', 'trip_summary',
]);

const listas = new Map();
const enCamino = new Map();
let sesion = 0;
let cambios = 0;

const leer = (clave, ahora) => {
  const lista = listas.get(clave);
  if (!lista) return null;
  if (ahora - lista.fecha <= VIGENCIA_LISTA_MS) return lista;
  listas.delete(clave);
  return null;
};

export const listaRecordada = (clave, ahora = Date.now()) => leer(clave, ahora)?.datos;

export const esReciente = (clave, ahora = Date.now()) => {
  const lista = leer(clave, ahora);
  return Boolean(lista) && lista.cambios === cambios && ahora - lista.fecha < RECIENTE_MS;
};

export const empezarConsulta = () => ({ sesion, cambios });

export const recordarLista = (clave, datos, consulta, ahora = Date.now()) => {
  if (consulta.sesion !== sesion) return;
  listas.delete(clave);
  listas.set(clave, { datos, fecha: ahora, cambios: consulta.cambios });
  if (listas.size > MAXIMO) listas.delete(listas.keys().next().value);
};

export const consultarLista = (clave, pedir) => {
  const pendiente = enCamino.get(clave);
  if (pendiente && pendiente.consulta.sesion === sesion && pendiente.consulta.cambios === cambios) return pendiente.promesa;
  const consulta = empezarConsulta();
  const promesa = (async () => {
    try {
      const datos = await pedir();
      recordarLista(clave, datos, consulta);
      return datos;
    } finally {
      if (enCamino.get(clave)?.consulta === consulta) enCamino.delete(clave);
    }
  })();
  enCamino.set(clave, { consulta, promesa });
  return promesa;
};

export const marcarListasViejas = () => { cambios += 1; };

export const olvidarListas = () => {
  sesion += 1;
  listas.clear();
};

const operacionDe = (cuerpo) => {
  if (typeof FormData !== 'undefined' && cuerpo instanceof FormData) return cuerpo.get('op');
  if (cuerpo instanceof URLSearchParams) return cuerpo.get('op');
  if (typeof cuerpo !== 'string') return null;
  try {
    return JSON.parse(cuerpo)?.op ?? null;
  } catch {
    return new URLSearchParams(cuerpo).get('op');
  }
};

export const puedeCambiarDatos = (url, cuerpo) => {
  if (!cuerpo) return false;
  const archivo = String(url).split('?')[0].split('/').pop();
  if (ARCHIVOS_SIN_EFECTO.has(archivo)) return false;
  const op = String(operacionDe(cuerpo) ?? '').toLowerCase();
  return !(op.startsWith('get') || LECTURAS_SIN_GET.has(op));
};
