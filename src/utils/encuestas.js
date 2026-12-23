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

export const BASE_CALIFICACION = 100;
export const ESCALA_RADAR = { min: 1, max: 5 };

const esNumero = (v) => v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v));

export const formatoCalificacion = (valor) => (esNumero(valor) ? Number(valor).toFixed(1) : '—');

export const nivelCalificacion = (valor, base = BASE_CALIFICACION) => {
  if (!esNumero(valor) || !base) return 'sin';
  const parte = Number(valor) / base;
  if (parte >= 0.9) return 'excelente';
  if (parte >= 0.7) return 'bien';
  if (parte >= 0.5) return 'regular';
  return 'mal';
};

export const ETIQUETA_NIVEL_RADAR = ['Muy malo', 'Malo', 'Regular', 'Bien', 'Muy bien'];

export const etiquetaRadar = (promedio) => {
  if (!esNumero(promedio)) return '—';
  const i = Math.min(ETIQUETA_NIVEL_RADAR.length - 1, Math.max(0, Math.round(Number(promedio)) - ESCALA_RADAR.min));
  return ETIQUETA_NIVEL_RADAR[i];
};

export const verticeRadar = (indice, total, radio, centro) => {
  const angulo = -Math.PI / 2 + (2 * Math.PI * indice) / total;
  return { x: centro + radio * Math.cos(angulo), y: centro + radio * Math.sin(angulo) };
};

export const radioDeValor = (valor, radioMaximo, { min, max } = ESCALA_RADAR) => {
  if (!esNumero(valor)) return 0;
  const acotado = Math.min(max, Math.max(min, Number(valor)));
  return ((acotado - min) / (max - min)) * radioMaximo;
};

export const puntosRadar = (ejes, radioMaximo, centro) =>
  ejes.map((eje, i) => ({ ...eje, ...verticeRadar(i, ejes.length, radioDeValor(eje.promedio, radioMaximo), centro) }));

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

export const operadoresParaFiltro = (conductores = []) =>
  conductores
    .map(c => {
      const nombre = String(c.nombre ?? '').trim() || `#${c.driver_id}`;
      const baja = (c.estado || 'Activo') === 'Baja';
      return { sujeto_id: Number(c.driver_id), sujeto: baja ? `${nombre} (baja)` : nombre, baja };
    })
    .sort((a, b) => Number(a.baja) - Number(b.baja) || a.sujeto.localeCompare(b.sujeto, 'es'));

export const encuestaParaPendiente = (catalogo = [], pendiente) => {
  const encuesta = catalogo.find(e => e.id === pendiente.encuesta_id);
  if (!encuesta) return null;
  return {
    ...encuesta,
    puede_responder: pendiente.puede_responder,
    sujetos: [{ id: pendiente.sujeto_id, nombre: pendiente.sujeto }],
  };
};
