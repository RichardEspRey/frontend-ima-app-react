export const EVENTOS_ENCUESTA = {
  SALIDA_VIAJE: 'viaje.salida',
  ALMOST_OVER_VIAJE: 'viaje.almost_over',
};

export const RESULTADO_ENCUESTA = {
  GUARDADA: 'guardada',
  CANCELADA: 'cancelada',
  PENDIENTE: 'pendiente',
  SIN_ENCUESTA: 'sin_encuesta',
};

export const ZONA_ENCUESTAS = 'America/Monterrey';

export const encuestasQuePuedeResponder = (encuestas = []) =>
  encuestas.filter(e => e.puede_responder && e.preguntas?.length > 0 && e.sujetos?.length > 0);

export const generaPendientes = (encuesta) => encuesta?.genera_pendientes !== false;

export const resultadoSinDialogo = (encuestas = []) =>
  encuestas.some(generaPendientes) ? RESULTADO_ENCUESTA.PENDIENTE : RESULTADO_ENCUESTA.SIN_ENCUESTA;

const llave = (encuestaId, sujetoId) => `${encuestaId}:${sujetoId}`;

export const valorElegido = (estado, encuestaId, sujetoId, preguntaId) =>
  estado[llave(encuestaId, sujetoId)]?.valores?.[preguntaId] ?? null;

export const elegirValor = (estado, encuestaId, sujetoId, preguntaId, opcionId) => {
  const k = llave(encuestaId, sujetoId);
  const actual = estado[k] ?? { valores: {}, comentario: '' };
  return { ...estado, [k]: { ...actual, valores: { ...actual.valores, [preguntaId]: opcionId } } };
};

export const comentarioDe = (estado, encuestaId, sujetoId) => estado[llave(encuestaId, sujetoId)]?.comentario ?? '';

export const cambiarComentario = (estado, encuestaId, sujetoId, comentario) => {
  const k = llave(encuestaId, sujetoId);
  const actual = estado[k] ?? { valores: {}, comentario: '' };
  return { ...estado, [k]: { ...actual, comentario } };
};

export const faltantes = (encuestas, estado) =>
  encuestas.reduce((total, e) => total + e.sujetos.reduce((porSujeto, s) =>
    porSujeto + e.preguntas.filter(p => !valorElegido(estado, e.id, s.id, p.id)).length, 0), 0);

export const armarEnvios = (encuesta, estado) =>
  encuesta.sujetos.map(s => ({
    sujeto_id: s.id,
    valores: Object.fromEntries(encuesta.preguntas.map(p => [p.id, valorElegido(estado, encuesta.id, s.id, p.id)])),
    comentario: comentarioDe(estado, encuesta.id, s.id).trim(),
  }));

export const formatoCalificacion = (promedio) =>
  promedio === null || promedio === undefined || Number.isNaN(Number(promedio)) ? '—' : Number(promedio).toFixed(1);

export const nivelCalificacion = (promedio) => {
  const n = Number(promedio);
  if (promedio === null || promedio === undefined || Number.isNaN(n)) return 'sin';
  if (n >= 4.5) return 'excelente';
  if (n >= 3.5) return 'bien';
  if (n >= 2.5) return 'regular';
  return 'mal';
};

export const fechaUtcLocal = (fechaUtc, zona = ZONA_ENCUESTAS) => {
  if (!fechaUtc) return '—';
  const fecha = new Date(`${String(fechaUtc).replace(' ', 'T')}Z`);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat('es-MX', {
    timeZone: zona, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(fecha);
};

export const indicePorSujeto = (calificaciones = []) =>
  new Map(calificaciones.map(c => [Number(c.sujeto_id), c]));

export const encuestaParaPendiente = (catalogo = [], pendiente) => {
  const encuesta = catalogo.find(e => e.id === pendiente.encuesta_id);
  if (!encuesta) return null;
  return {
    ...encuesta,
    puede_responder: pendiente.puede_responder,
    sujetos: [{ id: pendiente.sujeto_id, nombre: pendiente.sujeto }],
  };
};
