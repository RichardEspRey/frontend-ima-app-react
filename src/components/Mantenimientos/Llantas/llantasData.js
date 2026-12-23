// Datos de prueba (dummy) para la sección de Llantas. Cuando exista el endpoint,
// este archivo se sustituye por la llamada a la API; la forma de los datos se
// mantiene: { id, unidad, tipo, llantas: { [posicion]: { fecha, millas } } }.

// Esquema de ejes. En cada lado las posiciones van de afuera hacia adentro en
// el lado del conductor (izq) y de adentro hacia afuera en el del copiloto (der),
// igual que se ven en el dibujo.
export const ESQUEMAS = {
  camion: {
    totalLlantas: 10,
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
    totalLlantas: 8,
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

export const estadoLlanta = (millas) => {
  if (millas >= UMBRAL_MILLAS.critico) return 'critico';
  if (millas >= UMBRAL_MILLAS.alerta) return 'alerta';
  return 'ok';
};

const DIA_MS = 24 * 60 * 60 * 1000;

const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const fechaHoy = hoyISO;

export const diasDeUso = (fechaISO) => {
  const [y, m, d] = fechaISO.split('-').map(Number);
  const inicio = new Date(y, m - 1, d);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((hoy - inicio) / DIA_MS));
};

export const formatoFecha = (fechaISO) => {
  const [y, m, d] = fechaISO.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatoMillas = (n) => `${new Intl.NumberFormat('en-US').format(Math.round(n))} mi`;

// Generador pseudoaleatorio con semilla: los datos dummy no cambian entre recargas.
const aleatorio = (semilla) => {
  let a = semilla;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const restarDias = (dias) => {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const generarLlantas = (total, rnd) => {
  const llantas = {};
  for (let p = 1; p <= total; p += 1) {
    const dias = 8 + Math.floor(rnd() * 290);
    const millasPorDia = 220 + rnd() * 180;
    llantas[p] = { fecha: restarDias(dias), millas: Math.round((dias * millasPorDia) / 10) * 10 };
  }
  return llantas;
};

const generarUnidades = (tipo, nombres, semilla) => {
  const rnd = aleatorio(semilla);
  return nombres.map((unidad, i) => ({
    id: `${tipo}-${i + 1}`,
    unidad,
    tipo,
    llantas: generarLlantas(ESQUEMAS[tipo].totalLlantas, rnd),
  }));
};

export const CAMIONES_DUMMY = generarUnidades(
  'camion',
  ['101', '102', '103', '105', '108', '110', '112', '115', '118', '120'],
  20261215,
);

export const CAJAS_DUMMY = generarUnidades(
  'caja',
  ['C-201', 'C-202', 'C-204', 'C-207', 'C-209', 'C-211', 'C-214', 'C-216'],
  1215,
);

// La llanta con el cambio más antiguo (fecha menor) de una unidad.
export const cambioMasAntiguo = (unidad) => {
  const [posicion, llanta] = Object.entries(unidad.llantas)
    .sort(([, a], [, b]) => a.fecha.localeCompare(b.fecha))[0];
  return { posicion: Number(posicion), ...llanta };
};
