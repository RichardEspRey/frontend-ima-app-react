// Esquema de ejes y utilidades de la sección de Llantas. La forma de cada unidad
// que llega de la API (llantas.php, op get_llantas) es:
//   { id, unidad_id, unidad, tipo, llantas: { [posicion]: { fecha, millas, marca, proveedor } } }
// Una posición sin cambio registrado no viene en `llantas`.

// En cada lado las posiciones van de afuera hacia adentro en el lado del
// conductor (izq) y de adentro hacia afuera en el del copiloto (der), igual que
// se ven en el dibujo. Debe coincidir con ESQUEMA_LLANTAS de llantas.php.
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
  const ejes = ESQUEMAS[tipoUnidad].segmentos.flatMap((s) => s.ejes);
  const eje = ejes.find((e) => e.izq.includes(posicion) || e.der.includes(posicion));
  if (!eje) return [posicion];
  const todo = [...eje.izq, ...eje.der].sort((a, b) => a - b);
  if (tipoCambio === 'eje' || eje.izq.length === 1) return todo;
  return eje.izq.includes(posicion) ? [...eje.izq] : [...eje.der];
};

export const UMBRAL_MILLAS = { alerta: 60000, critico: 90000 };

// 'sinRegistro': la posición no tiene cambios; 'sinMillas': hay cambio pero no
// se pudieron calcular las millas (camión sin registros de odómetro).
export const estadoLlanta = (llanta) => {
  if (!llanta) return 'sinRegistro';
  if (llanta.millas === null || llanta.millas === undefined) return 'sinMillas';
  if (llanta.millas >= UMBRAL_MILLAS.critico) return 'critico';
  if (llanta.millas >= UMBRAL_MILLAS.alerta) return 'alerta';
  return 'ok';
};

const DIA_MS = 24 * 60 * 60 * 1000;

export const fechaHoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const diasDeUso = (fechaISO) => {
  const [y, m, d] = fechaISO.split('-').map(Number);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((hoy - new Date(y, m - 1, d)) / DIA_MS));
};

export const formatoFecha = (fechaISO) => {
  const [y, m, d] = fechaISO.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatoMillas = (n) => (n === null || n === undefined
  ? 'Sin millas'
  : `${new Intl.NumberFormat('en-US').format(Math.round(n))} mi`);

export const posicionesSinRegistro = (unidad) => {
  const total = ESQUEMAS[unidad.tipo].totalLlantas;
  return Array.from({ length: total }, (_, i) => i + 1).filter((p) => !unidad.llantas[p]);
};

// La llanta con el cambio más antiguo (fecha menor) de una unidad, o null si no
// tiene ningún cambio registrado.
export const cambioMasAntiguo = (unidad) => {
  const registros = Object.entries(unidad.llantas);
  if (!registros.length) return null;
  const [posicion, llanta] = registros.sort(([, a], [, b]) => a.fecha.localeCompare(b.fecha))[0];
  return { posicion: Number(posicion), ...llanta };
};
