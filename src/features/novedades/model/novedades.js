const LLAVE = 'ima-novedades-vistas';

/**
 * Compara dos versiones número por número.
 *
 * @param {string} a Una versión, por ejemplo `1.6.8`.
 * @param {string} b La otra.
 * @returns {number} `1` si `a` es mayor, `-1` si es menor y `0` si son iguales.
 */
export const compararVersiones = (a, b) => {
  const partes = (v) => String(v ?? '').split('.').map((n) => parseInt(n, 10) || 0);
  const [x, y] = [partes(a), partes(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const diferencia = (x[i] ?? 0) - (y[i] ?? 0);
    if (diferencia !== 0) return Math.sign(diferencia);
  }
  return 0;
};

/**
 * Las notas que una persona todavía no ha visto.
 *
 * Quien nunca ha visto ninguna recibe solo la más reciente, para no enseñarle el
 * historial completo la primera vez.
 *
 * @param {Array} notas Todas las notas.
 * @param {object} estado Dónde va la persona.
 * @param {string} estado.instalada La versión instalada.
 * @param {(string|null)} estado.vista La última versión que vio.
 * @returns {Array} Las pendientes, la más nueva primero.
 */
export const novedadesPendientes = (notas, { instalada, vista }) => {
  const publicadas = notas
    .filter((nota) => compararVersiones(nota.version, instalada) <= 0)
    .sort((a, b) => compararVersiones(b.version, a.version));
  if (!vista) return publicadas.slice(0, 1);
  return publicadas.filter((nota) => compararVersiones(nota.version, vista) > 0);
};

const leerVistas = () => {
  try {
    return JSON.parse(localStorage.getItem(LLAVE)) ?? {};
  } catch {
    return {};
  }
};

/**
 * La última versión cuyas novedades vio una persona en esta computadora.
 *
 * @param {(string|number)} usuarioId La persona.
 * @returns {(string|null)} La versión, o `null` si no ha visto ninguna.
 */
export const versionVista = (usuarioId) => leerVistas()[usuarioId] ?? null;

/**
 * Anota que una persona ya vio las novedades de una versión.
 *
 * @param {(string|number)} usuarioId La persona.
 * @param {string} version La versión instalada.
 * @returns {void}
 */
export const marcarVista = (usuarioId, version) => {
  try {
    localStorage.setItem(LLAVE, JSON.stringify({ ...leerVistas(), [usuarioId]: version }));
  } catch (error) {
    console.error('No se pudo guardar que ya viste las novedades:', error);
  }
};
