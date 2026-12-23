const API = import.meta.env.VITE_API_HOST;

export const obtenerViaje = async (tripId, { reciente = false } = {}) => {
  const cuerpo = new FormData();
  cuerpo.append('op', 'getById');
  cuerpo.append('trip_id', tripId);
  const respuesta = await fetch(`${API}/new_trips.php`, { method: 'POST', body: cuerpo, sinCopia: reciente });
  const datos = await respuesta.json();
  if (!respuesta.ok || datos.status !== 'success' || !datos.trip) throw new Error(datos.message || 'No se pudo cargar el viaje');
  return datos;
};
