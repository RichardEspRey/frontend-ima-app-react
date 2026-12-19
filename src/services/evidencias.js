const apiHost = import.meta.env.VITE_API_HOST;

const leerRespuesta = async (res, mensaje) => {
  const texto = await res.text();
  let data;
  try {
    data = JSON.parse(texto);
  } catch {
    throw new Error(mensaje);
  }
  if (!res.ok || data.status !== 'success') throw new Error(data.message || mensaje);
  return data;
};

export const subirEvidenciasDiesel = async ({ registroId, tripId, archivos }) => {
  if (!archivos.length) return;
  const fd = new FormData();
  fd.append('op', 'tickets');
  fd.append('tipo_gasto', 'diesel');
  fd.append('trip_id', tripId);
  fd.append('id_register', registroId);
  archivos.forEach((archivo) => fd.append('documento[]', archivo, archivo.name));
  const res = await fetch(`${apiHost}/formularios.php`, { method: 'POST', body: fd });
  await leerRespuesta(res, 'No se pudieron subir los archivos nuevos.');
};

export const quitarEvidenciasDiesel = async ({ tripId, ids }) => {
  if (!ids.length) return [];
  const fd = new FormData();
  fd.append('op', 'delete_ticket');
  fd.append('tipo_gasto', 'diesel');
  fd.append('trip_id', tripId);
  ids.forEach((id) => fd.append('id[]', id));
  const res = await fetch(`${apiHost}/formularios.php`, { method: 'POST', body: fd });
  const data = await leerRespuesta(res, 'No se pudieron quitar los archivos.');
  const fallidos = (data.data || []).filter((r) => !r.dbDeleted).map((r) => String(r.id));
  if (fallidos.length) throw new Error(`No se pudieron quitar ${fallidos.length} de ${ids.length} archivos.`);
  return ids;
};
