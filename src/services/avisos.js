import {
  avisosDeComentarios,
  avisosSinDiesel,
  avisosDeDespacho,
  avisosDeDiesel,
  avisosDeDocumentos,
  avisosDeProgramacion,
  avisosDeSafety,
  avisosDeVencimientos,
  avisosSinFallas,
  avisosSinInspeccion,
  corteDiario,
  corteSemanal,
  documentosConVencimiento,
  recortarAvisos,
  resumenSemanalDeDocumentos,
} from '../utils/avisos';
import { obtenerInspeccionesSinFallas, obtenerViajesSinInspeccion } from './mantenimiento';

import { pedirCatalogo, VIGENCIA_UNIDADES_MS } from '../utils/catalogos';
import { listarSolicitudes, misSolicitudes } from './solicitudesGastos';
import { avisosDeMisSolicitudes, avisosDeSolicitudesPendientes } from '../utils/solicitudesGastos';

const apiHost = import.meta.env.VITE_API_HOST;

const pedir = async (archivo, campos) => {
  const fd = new FormData();
  Object.entries(campos).forEach(([clave, valor]) => fd.append(clave, valor));
  const res = await fetch(`${apiHost}/${archivo}`, { method: 'POST', body: fd });
  const data = await res.json();
  if (data.status !== 'success') throw new Error(data.message || `No se pudo consultar ${archivo}`);
  return data;
};

const leer = (llave, porDefecto) => {
  try {
    const valor = JSON.parse(localStorage.getItem(llave) || 'null');
    return valor ?? porDefecto;
  } catch {
    return porDefecto;
  }
};

const guardar = (llave, valor) => {
  try {
    localStorage.setItem(llave, JSON.stringify(valor));
  } catch {
    return;
  }
};

const pedirAvisos = (op, campos = {}) => pedir('Notifications.php', { op, ...campos });

export const obtenerMisCategorias = async (usuarioId) => {
  const data = await pedirAvisos('getMisCategorias', { user_id: usuarioId });
  return Array.isArray(data.categorias) ? data.categorias : [];
};

export const obtenerMisAvisos = async (usuarioId, firma) => {
  const data = await pedirAvisos('getMisAvisos', { user_id: usuarioId, firma });
  if (!data.sin_cambios && ![data.categorias, data.al_dia, data.avisos].every(Array.isArray)) {
    throw new Error('Los avisos llegaron incompletos');
  }
  return data;
};

const llaveDeDocumentos = (usuarioId) => `avisos_documentos_${usuarioId}`;

export const olvidarDocumentosVistos = (usuarioId) => {
  try {
    localStorage.removeItem(llaveDeDocumentos(usuarioId));
  } catch {
    return;
  }
};

export const suscriptoresDe = (categoria) => ({
  obtenerSuscriptores: async () => (await pedirAvisos('getSuscriptores', { categoria })).users || [],
  obtenerDisponibles: async () => (await pedirAvisos('getDisponibles', { categoria })).users || [],
  suscribir: ({ userId, usuarioId }) =>
    pedirAvisos('suscribir', { categoria, user_id: userId, id_usuario: usuarioId ?? '' }),
  desuscribir: ({ userId }) => pedirAvisos('desuscribir', { categoria, user_id: userId }),
});

const crearConsultaDiaria = (calcular) => () => {
  let ultimo = { fecha: null, avisos: [] };
  return async () => {
    const corte = corteDiario(new Date());
    if (ultimo.fecha === corte.fecha) return ultimo.avisos;
    ultimo = { fecha: corte.fecha, avisos: await calcular(corte) };
    return ultimo.avisos;
  };
};

export const crearConsultaDeDiesel = crearConsultaDiaria(async (corte) => {
  const data = await pedir('formularios.php', { op: 'getAll_diesel' });
  return avisosDeDiesel(Array.isArray(data.id) ? data.id : [], corte);
});

export const crearConsultaDeSafety = crearConsultaDiaria(async (corte) => {
  const data = await pedir('safety.php', { op: 'get_safety_trips' });
  return avisosDeSafety(Array.isArray(data.data) ? data.data : [], corte);
});

export const crearConsultaDeDocumentos = crearConsultaDiaria(async (corte) => {
  const [ima, conductores, camiones, cajas] = await Promise.all([
    pedir('IMA_Docsv2.php', { op: 'getAll' }),
    pedir('drivers_v2.php', { op: 'getInitData' }),
    pedir('trucks_v2.php', { op: 'getInitData' }),
    pedir('cajas_v2.php', { op: 'getInitData' }),
  ]);
  const documentos = documentosConVencimiento({ ima, conductores, camiones, cajas });
  return [
    ...avisosDeVencimientos(documentos, corte),
    ...resumenSemanalDeDocumentos(documentos, corteSemanal(new Date()), corte.fecha),
  ];
});

const nombresDeOperadoresActivos = async () => {
  try {
    const data = await pedirCatalogo('drivers.php', 'getDriversActivosComplete', { vigenciaMs: VIGENCIA_UNIDADES_MS });
    return (data.drivers ?? []).map((d) => d.nombre);
  } catch {
    return null;
  }
};

export const consultarAvisosDeMantenimiento = async () => {
  const [sinFallas, sinInspeccion, activos] = await Promise.all([
    obtenerInspeccionesSinFallas(),
    obtenerViajesSinInspeccion(),
    nombresDeOperadoresActivos(),
  ]);
  return [...avisosSinFallas(sinFallas, new Date()), ...avisosSinInspeccion(sinInspeccion, activos)];
};

export const consultarAvisosDeProgramacion = async (usuarioId) => {
  const llave = `avisos_programacion_${usuarioId}`;
  const data = await pedir('Programacion_viajes.php', { op: 'getAll' });
  const { avisos, vistas } = avisosDeProgramacion(Array.isArray(data.data) ? data.data : [], leer(llave, {}), new Date());
  guardar(llave, vistas);
  return avisos;
};

export const consultarAvisosDeDespacho = async (usuario) => {
  const llave = llaveDeDocumentos(usuario.id);
  const data = await pedir('new_tripsv2.php', {
    op: 'getPaginated',
    page: 0,
    limit: 100,
    tabValue: 1,
    filterDirection: 'All',
    user_id: usuario.id,
    user_type: usuario.tipo_usuario || '',
  });
  const viajes = Array.isArray(data.trips) ? data.trips : [];
  const ahora = new Date();
  const guardado = leer(llave, { base: null, avisos: [] });
  const { avisos: nuevos, base } = avisosDeDocumentos(viajes, guardado.base, ahora);
  const deDocumentos = recortarAvisos([...nuevos, ...(guardado.avisos || [])], ahora);
  guardar(llave, { base, avisos: deDocumentos });
  return [...avisosDeDespacho(viajes), ...deDocumentos];
};

export const consultarAvisosDeComentarios = async (usuarioId) => {
  const data = await pedirAvisos('getComentariosViaje');
  return avisosDeComentarios(Array.isArray(data.comentarios) ? data.comentarios : [], { usuarioId });
};

export const consultarAvisosSinDiesel = async () => {
  const data = await pedirAvisos('getViajesSinDiesel');
  return avisosSinDiesel(Array.isArray(data.viajes) ? data.viajes : []);
};

export const consultarAvisosDeSolicitudesGastos = async (usuarioId) =>
  avisosDeSolicitudesPendientes(await listarSolicitudes('pendiente'), { usuarioId });

export const consultarAvisosDeMisSolicitudesGastos = async () => avisosDeMisSolicitudes(await misSolicitudes());
