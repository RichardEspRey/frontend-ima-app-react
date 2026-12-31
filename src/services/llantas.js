const apiHost = import.meta.env.VITE_API_HOST;

const pedir = async (op, campos = {}) => {
  const fd = new FormData();
  fd.append('op', op);
  Object.entries(campos).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null) fd.append(clave, valor);
  });
  const res = await fetch(`${apiHost}/llantas.php`, { method: 'POST', body: fd });
  const json = await res.json().catch(() => null);
  if (!json || json.status !== 'success') throw new Error(json?.message || `Error ${res.status} en llantas.php`);
  return json;
};

// tipo: 'camion' | 'caja'
export const obtenerLlantas = async (tipo) => (await pedir('get_llantas', { tipo_unidad: tipo })).data;

// Camiones y cajas juntos; cada unidad trae su `tipo`.
export const obtenerUnidadesConLlantas = async () => {
  const [camiones, cajas] = await Promise.all([obtenerLlantas('camion'), obtenerLlantas('caja')]);
  return [...camiones, ...cajas];
};

export const registrarCambioDeLlantas = ({ unidad, tipoCambio, posiciones, fecha, marca, proveedor, comentarios, usuarioId }) =>
  pedir('registrar_cambio', {
    tipo_unidad: unidad.tipo,
    unidad_id: unidad.unidad_id,
    tipo_cambio: tipoCambio,
    posiciones: JSON.stringify(posiciones),
    fecha_cambio: fecha,
    marca,
    proveedor,
    comentarios,
    usuario_id: usuarioId,
  });

export const obtenerHistorialLlantas = async (unidad) =>
  (await pedir('get_historial', { tipo_unidad: unidad.tipo, unidad_id: unidad.unidad_id })).data;
