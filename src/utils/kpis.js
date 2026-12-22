export const SENTIDO = { MINIMO: 'minimo', TOPE: 'tope' };

export const BASES_FECHA = [
  { id: 'regreso', nombre: 'Fecha de regreso' },
  { id: 'salida', nombre: 'Fecha de salida' },
];

export const BASES_FECHA_ETAPA = [
  { id: 'regreso', nombre: 'Fecha de entrega' },
  { id: 'salida', nombre: 'Fecha de carga' },
];

export const cuentaEtapas = (kpi) => kpi?.cuenta === 'etapas';

export const basesFechaDe = (kpi) => (cuentaEtapas(kpi) ? BASES_FECHA_ETAPA : BASES_FECHA);

export const ESTADO_MES = {
  CUMPLE: 'cumple',
  FALLA: 'falla',
  EN_CURSO: 'en_curso',
  SIN_META: 'sin_meta',
};

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const partesMes = (mes) => {
  const [anio, numero] = String(mes || '').split('-').map(Number);
  return { anio, indice: numero - 1 };
};

export const mesCorto = (mes) => {
  const { anio, indice } = partesMes(mes);
  if (!MESES_CORTOS[indice]) return String(mes || '');
  return `${MESES_CORTOS[indice]} ${String(anio).slice(-2)}`;
};

export const mesLargo = (mes) => {
  const { anio, indice } = partesMes(mes);
  if (!MESES_LARGOS[indice]) return String(mes || '');
  return `${MESES_LARGOS[indice]} ${anio}`;
};

const tieneMeta = (meta) => meta !== null && meta !== undefined && meta !== '' && Number.isFinite(Number(meta));

export const cumpleMeta = (valor, meta, sentido) => {
  if (!tieneMeta(meta)) return null;
  return sentido === SENTIDO.TOPE ? Number(valor) <= Number(meta) : Number(valor) >= Number(meta);
};

export const estadoMes = (valor, meta, sentido, enCurso = false) => {
  const cumple = cumpleMeta(valor, meta, sentido);
  if (cumple === null) return ESTADO_MES.SIN_META;
  if (!enCurso) return cumple ? ESTADO_MES.CUMPLE : ESTADO_MES.FALLA;
  if (sentido === SENTIDO.TOPE) return cumple ? ESTADO_MES.EN_CURSO : ESTADO_MES.FALLA;
  return cumple ? ESTADO_MES.CUMPLE : ESTADO_MES.EN_CURSO;
};

export const MESES_EN_INICIO = 5;

export const conUltimosMeses = (kpi, cuantos) => {
  if (!kpi || !Number.isInteger(cuantos) || cuantos <= 0) return kpi;
  const serie = kpi.serie ?? [];
  return serie.length <= cuantos ? kpi : { ...kpi, serie: serie.slice(-cuantos) };
};

export const mesesConEstado = (kpi) => {
  const serie = kpi?.serie ?? [];
  return serie.map((m, i) => ({
    ...m,
    enCurso: i === serie.length - 1,
    estado: estadoMes(m.valor, kpi.meta, kpi.sentido, i === serie.length - 1),
  }));
};

export const resumenKpi = (kpi) => {
  const meses = mesesConEstado(kpi);
  const cerrados = meses.filter((m) => !m.enCurso);
  return {
    meses,
    actual: meses[meses.length - 1] ?? null,
    anterior: cerrados[cerrados.length - 1] ?? null,
    cumplidos: cerrados.filter((m) => m.estado === ESTADO_MES.CUMPLE).length,
    evaluados: cerrados.filter((m) => m.estado !== ESTADO_MES.SIN_META).length,
  };
};

export const formatoValor = (valor, decimales = 0) =>
  Number(valor || 0).toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

export const textoMeta = (kpi) => {
  if (!tieneMeta(kpi?.meta)) return 'Sin meta';
  const signo = kpi.sentido === SENTIDO.TOPE ? 'Máximo' : 'Meta';
  return `${signo} ${formatoValor(kpi.meta, kpi.decimales)} ${kpi.unidad}`;
};

export const usaBaseFecha = (kpi) => Boolean(kpi?.base_fecha);

export const agruparPorModulo = (kpis = []) => {
  const modulos = [];
  const porModulo = new Map();
  kpis.forEach((kpi) => {
    const modulo = kpi.modulo || 'General';
    if (!porModulo.has(modulo)) {
      porModulo.set(modulo, []);
      modulos.push(modulo);
    }
    porModulo.get(modulo).push(kpi);
  });
  return modulos.map((modulo) => ({ modulo, kpis: porModulo.get(modulo) }));
};

export const validarMeta = (texto) => {
  const limpio = String(texto ?? '').trim();
  if (limpio === '') return { ok: true, meta: null };
  const numero = Number(limpio);
  if (!Number.isFinite(numero) || numero < 0) return { ok: false, error: 'Ingresa un número igual o mayor a 0.' };
  return { ok: true, meta: Math.round(numero * 100) / 100 };
};

export const nombreBaseFecha = (base, kpi) => {
  if (cuentaEtapas(kpi)) return base === 'salida' ? 'carga' : 'entrega';
  return base === 'salida' ? 'salida' : 'regreso';
};

export const textoSinFecha = (kpi) => {
  const total = Number(kpi?.sin_fecha) || 0;
  if (kpi?.cuenta === 'cargas') {
    return {
      corto: `${total} ${total === 1 ? 'carga' : 'cargas'} sin Fleet One`,
      detalle: `${total === 1 ? 'Una carga de diesel' : `${total} cargas de diesel`} de los últimos 12 meses no ${total === 1 ? 'tiene' : 'tienen'} capturado lo que cobró Fleet One, así que no ${total === 1 ? 'entra' : 'entran'} en el precio. Captúralo en Diesel para que cuenten.`,
    };
  }
  if (cuentaEtapas(kpi)) {
    return {
      corto: `${total} ${total === 1 ? 'etapa' : 'etapas'} sin fecha`,
      detalle: `${total === 1 ? 'Una etapa con carga' : `${total} etapas con carga`} de los últimos 12 meses no ${total === 1 ? 'tiene' : 'tienen'} fecha de carga ni de entrega, así que no ${total === 1 ? 'entra' : 'entran'} en ninguna barra. Captura la fecha en la etapa para que cuenten.`,
    };
  }
  const fecha = nombreBaseFecha(kpi?.base_fecha, kpi);
  return {
    corto: `${total} ${total === 1 ? 'viaje' : 'viajes'} sin fecha de ${fecha}`,
    detalle: `${total === 1 ? 'Un viaje completado' : `${total} viajes completados`} de los últimos 12 meses no ${total === 1 ? 'tiene' : 'tienen'} fecha de ${fecha}, así que no ${total === 1 ? 'entra' : 'entran'} en ninguna barra. Captura la fecha en el viaje para que cuenten.`,
  };
};

export const conMetaDeBorrador = (kpi, texto) => {
  if (!kpi) return kpi;
  const validada = validarMeta(texto);
  return validada.ok ? { ...kpi, meta: validada.meta } : kpi;
};

export const metaComoTexto = (kpi) => (kpi?.meta === null || kpi?.meta === undefined ? '' : String(kpi.meta));
