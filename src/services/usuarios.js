const apiHost = import.meta.env.VITE_API_HOST;

const pedirFeatures = async (campos) => {
  const fd = new FormData();
  Object.entries(campos).forEach(([clave, valor]) => fd.append(clave, valor ?? ''));
  const res = await fetch(`${apiHost}/features.php`, { method: 'POST', body: fd });
  const data = await res.json();
  if (data.status !== 'success') throw new Error(data.message || 'No se pudo completar el cambio.');
  return data;
};

export const darDeBaja = (userId, motivo) =>
  pedirFeatures({ op: 'dar_de_baja', user_id: userId, motivo: String(motivo ?? '').trim() });

export const reactivarUsuario = (userId) =>
  pedirFeatures({ op: 'reactivar_usuario', user_id: userId });

export const obtenerMiPerfil = async () => (await pedirFeatures({ op: 'mi_perfil' })).perfil;
