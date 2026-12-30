const LLAVE = 'ima-novedades-vistas';

export const compararVersiones = (a, b) => {
  const partes = (v) => String(v ?? '').split('.').map((n) => parseInt(n, 10) || 0);
  const [x, y] = [partes(a), partes(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const diferencia = (x[i] ?? 0) - (y[i] ?? 0);
    if (diferencia !== 0) return Math.sign(diferencia);
  }
  return 0;
};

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

export const versionVista = (usuarioId) => leerVistas()[usuarioId] ?? null;

export const marcarVista = (usuarioId, version) => {
  try {
    localStorage.setItem(LLAVE, JSON.stringify({ ...leerVistas(), [usuarioId]: version }));
  } catch (error) {
    console.error('No se pudo guardar que ya viste las novedades:', error);
  }
};
