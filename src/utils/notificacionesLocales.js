export const MAX_GUARDADAS = 500;

export const EVENTO_NOTIFICACIONES_LOCALES = 'ima:notificaciones-locales';

export const llaveLeidas = (userId) => `notif_seen_ids_${userId}`;
export const llaveOcultas = (userId) => `notif_hidden_ids_${userId}`;

export const leerIds = (llave) => {
  try {
    return new Set(JSON.parse(localStorage.getItem(llave) || '[]'));
  } catch {
    return new Set();
  }
};

export const guardarIds = (llave, ids) => {
  try {
    localStorage.setItem(llave, JSON.stringify([...ids].slice(-MAX_GUARDADAS)));
  } catch {
    return;
  }
};

export const restaurarOcultas = (userId) => {
  guardarIds(llaveOcultas(userId), new Set());
  window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_LOCALES));
};
