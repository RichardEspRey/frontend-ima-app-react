// Esquema de ejes. En cada lado las posiciones van de afuera hacia adentro en el
// lado del conductor (izq) y de adentro hacia afuera en el del copiloto (der).
// Debe coincidir con ESQUEMA_LLANTAS de la API (llantas.php).
export const ESQUEMAS = {
  camion: {
    nombre: 'Camión',
    segmentos: [
      { forma: 'cabina', ejes: [{ nombre: 'Dirección', izq: [1], der: [2] }] },
      {
        forma: 'trasera',
        ejes: [
          { nombre: 'Tracción 1', izq: [3, 4], der: [5, 6] },
          { nombre: 'Tracción 2', izq: [7, 8], der: [9, 10] },
        ],
      },
    ],
  },
  caja: {
    nombre: 'Caja',
    segmentos: [
      {
        forma: 'caja',
        relleno: 140,
        ejes: [
          { nombre: 'Eje 1', izq: [1, 2], der: [3, 4] },
          { nombre: 'Eje 2', izq: [5, 6], der: [7, 8] },
        ],
      },
    ],
  },
};

export const UMBRAL_MILLAS = { alerta: 60000, critico: 90000 };

const DIA_MS = 24 * 60 * 60 * 1000;

const aFecha = (iso) => {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return partes ? new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])) : null;
};

const esMillaje = (millas) => millas !== null && millas !== undefined && millas !== '' && Number.isFinite(Number(millas));

export const posicionesDe = (tipo) =>
  (ESQUEMAS[tipo]?.segmentos ?? []).flatMap((s) => s.ejes.flatMap((eje) => [...eje.izq, ...eje.der])).sort((a, b) => a - b);

export const estadoLlanta = (llanta) => {
  if (!esMillaje(llanta?.millas)) return 'sin-dato';
  if (Number(llanta.millas) >= UMBRAL_MILLAS.critico) return 'critico';
  if (Number(llanta.millas) >= UMBRAL_MILLAS.alerta) return 'alerta';
  return 'ok';
};

export const diasDeUso = (iso, hoy = new Date()) => {
  const inicio = aFecha(iso);
  if (!inicio) return null;
  const dia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.max(0, Math.round((dia - inicio) / DIA_MS));
};

export const formatoFecha = (iso) =>
  aFecha(iso)?.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) ?? '—';

export const formatoMillas = (millas) =>
  (esMillaje(millas) ? `${new Intl.NumberFormat('en-US').format(Math.round(Number(millas)))} mi` : '—');

export const cambioMasAntiguo = (unidad) =>
  posicionesDe(unidad?.tipo)
    .map((posicion) => ({ posicion, ...unidad.llantas?.[posicion] }))
    .filter((llanta) => aFecha(llanta.fecha))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0] ?? null;

export const estadoUnidad = (unidad) => {
  const estados = posicionesDe(unidad?.tipo).map((p) => estadoLlanta(unidad.llantas?.[p]));
  const peor = ['critico', 'alerta', 'sin-dato'].find((e) => estados.includes(e)) ?? 'ok';
  return { estado: peor, cantidad: estados.filter((e) => e === peor).length };
};

export const filasDeLlantas = (unidades) =>
  unidades
    .map((unidad) => ({ unidad, antiguo: cambioMasAntiguo(unidad), ...estadoUnidad(unidad) }))
    .sort((a, b) => (a.antiguo?.fecha ?? '').localeCompare(b.antiguo?.fecha ?? ''));

export const TIPOS_CAMBIO = [
  { valor: 'llanta', etiqueta: 'Una llanta', ayuda: 'Toca la llanta que se cambió.' },
  { valor: 'yoyo', etiqueta: 'Yoyo', ayuda: 'Toca una llanta: se marca su par (yoyo).' },
  { valor: 'eje', etiqueta: 'Eje completo', ayuda: 'Toca una llanta: se marca toda la línea del eje.' },
];

// Las posiciones que se marcan al tocar una llanta según el tipo de cambio.
//   llanta: solo esa.
//   yoyo:   el par del mismo lado (L3+L4). En el eje de dirección, con una sola
//           llanta por lado, el yoyo es L1+L2, igual que el eje.
//   eje:    toda la línea (L3-L6).
export const grupoDeLlanta = (tipoUnidad, tipoCambio, posicion) => {
  if (tipoCambio === 'llanta') return [posicion];
  const eje = (ESQUEMAS[tipoUnidad]?.segmentos ?? []).flatMap((s) => s.ejes)
    .find((e) => e.izq.includes(posicion) || e.der.includes(posicion));
  if (!eje) return [posicion];
  if (tipoCambio === 'eje' || eje.izq.length === 1) return [...eje.izq, ...eje.der].sort((a, b) => a - b);
  return eje.izq.includes(posicion) ? [...eje.izq] : [...eje.der];
};
