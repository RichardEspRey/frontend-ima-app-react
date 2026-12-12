const apiHost = import.meta.env.VITE_API_HOST;

export class ErrorKpis extends Error {
  constructor(mensaje, codigo) {
    super(mensaje);
    this.codigo = codigo;
  }
}

const pedir = async (op, campos = {}) => {
  const fd = new FormData();
  fd.append('op', op);
  Object.entries(campos).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null) fd.append(clave, valor);
  });
  const res = await fetch(`${apiHost}/kpis.php`, { method: 'POST', body: fd });
  let json = null;
  try { json = await res.json(); } catch { json = null; }
  if (!res.ok || json?.status !== 'success') {
    throw new ErrorKpis(json?.message || 'No se pudo comunicar con KPIs.', res.status);
  }
  return json;
};

export const obtenerMisKpis = async () => (await pedir('mios')).kpis ?? [];

export const obtenerCatalogoKpis = async () => (await pedir('catalogo')).kpis ?? [];

export const obtenerSuscriptoresKpis = async () => {
  const json = await pedir('suscriptores');
  return { suscripciones: json.suscripciones ?? [], personas: json.personas ?? [] };
};

export const asignarKpi = (kpi, userId, dentro) =>
  pedir(dentro ? 'suscribir' : 'desuscribir', { kpi, user_id: userId });

export const guardarMetaKpi = (kpi, { meta, baseFecha }) =>
  pedir('guardar_meta', { kpi, meta: meta ?? '', base_fecha: baseFecha });
