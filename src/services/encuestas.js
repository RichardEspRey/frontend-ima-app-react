import { pedirCatalogo, VIGENCIA_UNIDADES_MS } from '../utils/catalogos';

const apiHost = import.meta.env.VITE_API_HOST;

export class ErrorEncuestas extends Error {
  constructor(mensaje, codigo) {
    super(mensaje);
    this.codigo = codigo;
  }
}

const pedir = async (op, campos = {}) => {
  const fd = new FormData();
  fd.append('op', op);
  Object.entries(campos).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') fd.append(clave, valor);
  });
  const res = await fetch(`${apiHost}/encuestas.php`, { method: 'POST', body: fd });
  let json = null;
  try { json = await res.json(); } catch { json = null; }
  if (!res.ok || json?.status !== 'success') {
    throw new ErrorEncuestas(json?.message || 'No se pudo comunicar con Encuestas.', res.status);
  }
  return json;
};

export const encuestasParaEvento = async (evento, contextoId) =>
  (await pedir('paraEvento', { evento, contexto_id: contextoId })).encuestas ?? [];

export const guardarEncuesta = (encuestaId, contextoId, envios) =>
  pedir('guardar', { encuesta_id: encuestaId, contexto_id: contextoId, envios: JSON.stringify(envios) });

export const obtenerPendientes = async () => (await pedir('pendientes')).pendientes ?? [];

export const obtenerRespondidas = async ({ pagina = 0, porPagina = 25, encuestaId, sujetoId } = {}) => {
  const json = await pedir('respondidas', { pagina, por_pagina: porPagina, encuesta_id: encuestaId, sujeto_id: sujetoId });
  return { total: json.total ?? 0, respuestas: json.respuestas ?? [] };
};

export const obtenerDetalle = async (respuestaId) => (await pedir('detalle', { respuesta_id: respuestaId })).valores ?? [];

export const obtenerCalificaciones = async (sujetoTipo = 'conductor') =>
  (await pedir('calificaciones', { sujeto_tipo: sujetoTipo })).calificaciones ?? [];

export const obtenerCatalogo = async () => (await pedir('catalogo')).encuestas ?? [];

export const obtenerPerfil = async (sujetoId, sujetoTipo = 'conductor') =>
  pedir('perfil', { sujeto_id: sujetoId, sujeto_tipo: sujetoTipo });

export const obtenerConductores = async () => {
  const json = await pedirCatalogo('drivers_v2.php', 'getInitData', { vigenciaMs: VIGENCIA_UNIDADES_MS });
  if (json?.status !== 'success') throw new ErrorEncuestas(json?.message || 'No se pudo cargar la lista de operadores.');
  return json.drivers ?? [];
};
