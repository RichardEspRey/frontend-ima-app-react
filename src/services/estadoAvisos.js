const pedir = async (op, campos) => {
  const fd = new FormData();
  fd.append('op', op);
  Object.entries(campos).forEach(([clave, valor]) => fd.append(clave, valor));
  const res = await fetch(`${import.meta.env.VITE_API_HOST}/Notifications.php`, {
    method: 'POST',
    body: fd,
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json();
  if (data.status !== 'success') throw new Error(data.message || 'No se pudo consultar lo leído en la campana');
  return data;
};

export const obtener = async (usuarioId) => {
  const { leidos, ocultos } = await pedir('getEstadoAvisos', { user_id: usuarioId });
  if (!Array.isArray(leidos) || !Array.isArray(ocultos)) throw new Error('Respuesta incompleta de la campana');
  return { leidos, ocultos };
};

export const enviar = (usuarioId, cambios) =>
  pedir('read_guardar_avisos', { user_id: usuarioId, cambios: JSON.stringify(cambios) });
