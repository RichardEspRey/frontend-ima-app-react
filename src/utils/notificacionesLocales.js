export const MAX_GUARDADAS = 2000;
export const CAMBIOS_POR_ENVIO = 200;
export const LARGO_MAXIMO_ID = 190;

export const EVENTO_NOTIFICACIONES_LOCALES = 'ima:notificaciones-locales';

export const llaveLeidas = (userId) => `notif_seen_ids_${userId}`;
export const llaveOcultas = (userId) => `notif_hidden_ids_${userId}`;
export const llavePendientes = (userId) => `notif_pendientes_${userId}`;
export const llaveCompartida = (userId) => `notif_compartida_${userId}`;

const enMemoria = new Map();

const leer = (llave, porDefecto) => {
  if (enMemoria.has(llave)) return enMemoria.get(llave);
  try {
    return JSON.parse(localStorage.getItem(llave) || 'null') ?? porDefecto;
  } catch {
    return porDefecto;
  }
};

const guardar = (llave, valor) => {
  try {
    localStorage.setItem(llave, JSON.stringify(valor));
    enMemoria.delete(llave);
  } catch {
    enMemoria.set(llave, valor);
  }
};

export const leerIds = (llave) => {
  const ids = leer(llave, []);
  return new Set(Array.isArray(ids) ? ids.map(String) : []);
};

export const guardarIds = (llave, ids) => guardar(llave, [...ids].slice(-MAX_GUARDADAS));

export const leerPendientes = (userId) => {
  const pendientes = leer(llavePendientes(userId), {});
  return pendientes && typeof pendientes === 'object' && !Array.isArray(pendientes) ? { ...pendientes } : {};
};

const guardarPendientes = (userId, pendientes) =>
  guardar(llavePendientes(userId), Object.fromEntries(Object.entries(pendientes).slice(-MAX_GUARDADAS)));

export const leerEstado = (userId) => ({
  leidas: leerIds(llaveLeidas(userId)),
  ocultas: leerIds(llaveOcultas(userId)),
});

const mismosIds = (a, b) => a.size === b.size && [...a].every((id) => b.has(id));

export const mismoEstado = (a, b) => mismosIds(a.leidas, b.leidas) && mismosIds(a.ocultas, b.ocultas);

export const aplicarCambios = ({ leidas, ocultas }, cambios) => {
  const estado = { leidas: new Set(leidas), ocultas: new Set(ocultas) };
  Object.entries(cambios).forEach(([id, cambio]) => {
    if (cambio.leido) estado.leidas.add(id);
    if (cambio.oculto === 1) estado.ocultas.add(id);
    if (cambio.oculto === 0) estado.ocultas.delete(id);
  });
  return estado;
};

const guardarEstado = (userId, { leidas, ocultas }) => {
  guardarIds(llaveLeidas(userId), leidas);
  guardarIds(llaveOcultas(userId), ocultas);
};

export const registrarCambios = (userId, ids, cambio) => {
  const cambios = Object.fromEntries([...ids].map((id) => [String(id), cambio]));
  if (Object.keys(cambios).length === 0) return;
  guardarEstado(userId, aplicarCambios(leerEstado(userId), cambios));

  const pendientes = leerPendientes(userId);
  Object.keys(cambios)
    .filter((id) => id.length <= LARGO_MAXIMO_ID)
    .forEach((id) => {
      pendientes[id] = { ...pendientes[id], ...cambio };
    });
  guardarPendientes(userId, pendientes);
};

export const restaurarOcultas = (userId) => {
  registrarCambios(userId, leerIds(llaveOcultas(userId)), { oculto: 0 });
  window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_LOCALES));
};

const prepararPrimeraVez = (userId) => {
  if (leer(llaveCompartida(userId), false)) return;
  const { leidas, ocultas } = leerEstado(userId);
  const previos = {};
  leidas.forEach((id) => {
    previos[id] = { leido: 1 };
  });
  ocultas.forEach((id) => {
    previos[id] = { ...previos[id], oculto: 1 };
  });
  const pendientes = leerPendientes(userId);
  Object.entries(previos)
    .filter(([id]) => id.length <= LARGO_MAXIMO_ID)
    .forEach(([id, cambio]) => {
      pendientes[id] = { ...cambio, ...pendientes[id] };
    });
  guardarPendientes(userId, pendientes);
};

const quitarEnviados = (userId, enviados) => {
  const pendientes = leerPendientes(userId);
  enviados.forEach(([id, cambio]) => {
    if (JSON.stringify(pendientes[id]) === JSON.stringify(cambio)) delete pendientes[id];
  });
  guardarPendientes(userId, pendientes);
};

const sincronizar = async (userId, { obtener, enviar }) => {
  prepararPrimeraVez(userId);
  const porEnviar = Object.entries(leerPendientes(userId));
  for (let i = 0; i < porEnviar.length; i += CAMBIOS_POR_ENVIO) {
    const lote = porEnviar.slice(i, i + CAMBIOS_POR_ENVIO);
    await enviar(userId, lote.map(([id, cambio]) => ({ id, ...cambio })));
    quitarEnviados(userId, lote);
  }
  guardar(llaveCompartida(userId), true);

  const { leidos, ocultos } = await obtener(userId);
  const delServidor = { leidas: new Set(leidos.map(String)), ocultas: new Set(ocultos.map(String)) };
  const deEsteEquipo = leerEstado(userId);
  [...deEsteEquipo.leidas].filter((id) => id.length > LARGO_MAXIMO_ID).forEach((id) => delServidor.leidas.add(id));
  [...deEsteEquipo.ocultas].filter((id) => id.length > LARGO_MAXIMO_ID).forEach((id) => delServidor.ocultas.add(id));
  guardarEstado(userId, aplicarCambios(delServidor, leerPendientes(userId)));
};

let cola = Promise.resolve();

export const sincronizarEstado = (userId, api) => {
  const turno = cola.then(() => sincronizar(userId, api)).then(
    () => true,
    () => false
  );
  cola = turno;
  return turno;
};
