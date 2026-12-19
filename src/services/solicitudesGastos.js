const apiHost = import.meta.env.VITE_API_HOST;

const pedir = async (archivo, op, campos = {}) => {
  const fd = new FormData();
  fd.append('op', op);
  Object.entries(campos).forEach(([clave, valor]) => fd.append(clave, valor ?? ''));
  let res;
  try {
    res = await fetch(`${apiHost}/${archivo}`, { method: 'POST', body: fd });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisa tu internet e intenta de nuevo.');
  }
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error('El servidor no respondió como se esperaba.');
  }
  if (data.status !== 'success') throw new Error(data.message || 'No se pudo completar la operación.');
  return data;
};

const solicitudes = (op, campos) => pedir('solicitudes_gastos.php', op, campos);

export const obtenerIdsConSolicitud = async () => new Set((await solicitudes('pendientes_ids')).ids || []);

export const solicitarEliminacion = (idGasto, motivo) => solicitudes('crear', { id_gasto: idGasto, motivo });

export const listarSolicitudes = async (estado = 'pendiente') => (await solicitudes('listar', { estado })).solicitudes || [];

export const misSolicitudes = async () => (await solicitudes('mias')).solicitudes || [];

export const resolverSolicitud = (id, decision, nota = '') => solicitudes('resolver', { id, decision, nota });

export const eliminarGasto = (idGasto, usuarioId) =>
  pedir('save_expense.php', 'deleteExpense', { id_gasto: idGasto, id_usuario: usuarioId ?? '' });

export const aprobarSolicitud = async (solicitud, usuarioId, nota = '') => {
  if (!solicitud.gasto?.eliminado) await eliminarGasto(solicitud.id_gasto, usuarioId);
  return resolverSolicitud(solicitud.id, 'aprobar', nota);
};
