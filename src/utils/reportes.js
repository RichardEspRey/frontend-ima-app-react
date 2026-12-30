export const RANGOS_HISTORIAL = [
  { valor: 6, etiqueta: '6 meses' },
  { valor: 12, etiqueta: '12 meses' },
];

export const PERIODOS_PRECIO = [
  { valor: 'day', etiqueta: 'Día' },
  { valor: 'week', etiqueta: 'Semana' },
  { valor: 'month', etiqueta: 'Mes' },
];

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export const esPeriodoValido = (periodo) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(periodo || ''));

export const etiquetaMes = (periodo) => {
  if (!esPeriodoValido(periodo)) return String(periodo || '—');
  const [anio, mes] = periodo.split('-').map(Number);
  return `${MESES_CORTOS[mes - 1]} ${String(anio).slice(-2)}`;
};

export const mesActual = (ahora = new Date()) =>
  `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;

export const inicioDelRango = (meses, ahora = new Date()) => new Date(ahora.getFullYear(), ahora.getMonth() - (meses - 1), 1);

export const ultimosMeses = (filas, meses, ahora = new Date()) => {
  const desde = mesActual(inicioDelRango(meses, ahora));
  const hasta = mesActual(ahora);
  return filas.filter((f) => esPeriodoValido(f.periodo) && f.periodo >= desde && f.periodo <= hasta);
};

export const finanzasPorMes = (filas = []) =>
  filas
    .filter((f) => esPeriodoValido(f.periodo))
    .map((f) => {
      const facturado = Number(f.total_rate) || 0;
      const cobrado = Number(f.total_paid) || 0;
      return {
        periodo: f.periodo,
        etiqueta: etiquetaMes(f.periodo),
        facturado,
        cobrado: Math.min(cobrado, facturado),
        porCobrar: Math.max(facturado - cobrado, 0),
      };
    })
    .sort((a, b) => a.periodo.localeCompare(b.periodo));

export const mantenimientoPorMes = (filas = []) =>
  filas
    .filter((f) => esPeriodoValido(f.periodo))
    .map((f) => ({ periodo: f.periodo, etiqueta: etiquetaMes(f.periodo), total: Number(f.total) || 0 }))
    .sort((a, b) => a.periodo.localeCompare(b.periodo));

export const dieselPorMes = (filas = []) =>
  filas
    .map((f) => {
      const periodo = `${String(f.anio ?? '').trim()}-${String(f.mes ?? '').trim().padStart(2, '0')}`;
      return {
        periodo,
        etiqueta: etiquetaMes(periodo),
        galones: Number(f.total_galones) || 0,
        monto: Number(f.total_monto) || 0,
        fleetone: Number(f.total_fleetone) || 0,
        precio: Number(f.avg_cost) || 0,
      };
    })
    .filter((f) => esPeriodoValido(f.periodo))
    .sort((a, b) => a.periodo.localeCompare(b.periodo));

export const fechaDePeriodo = (id) => {
  const texto = String(id || '');
  const semana = texto.match(/^(\d{4})-W(\d{1,2})$/);
  if (semana) {
    const anio = Number(semana[1]);
    const numero = Number(semana[2]);
    const cuatroEne = new Date(anio, 0, 4);
    const lunesSemana1 = new Date(anio, 0, 4 - ((cuatroEne.getDay() + 6) % 7));
    return new Date(lunesSemana1.getFullYear(), lunesSemana1.getMonth(), lunesSemana1.getDate() + (numero - 1) * 7);
  }
  const fecha = texto.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (fecha) return new Date(Number(fecha[1]), Number(fecha[2]) - 1, Number(fecha[3] || 1));
  return null;
};

export const etiquetaPeriodoPrecio = (id, periodo) => {
  if (periodo === 'month') return etiquetaMes(id);
  if (periodo === 'week') return String(id).replace(/^\d{4}-W0?/, 'Sem ');
  const fecha = fechaDePeriodo(id);
  return fecha ? `${fecha.getDate()} ${MESES_CORTOS[fecha.getMonth()]}` : String(id);
};

export const preciosEnRango = (filas = [], meses, periodo, ahora = new Date()) => {
  const desde = inicioDelRango(meses, ahora);
  return filas
    .map((f) => ({ id: f.id, fecha: fechaDePeriodo(f.id), precio: Number(f.y) || 0, galones: Number(f.x) || 0 }))
    .filter((f) => f.fecha && f.fecha >= desde && f.precio > 0)
    .sort((a, b) => a.fecha - b.fecha)
    .map((f) => ({ ...f, etiqueta: etiquetaPeriodoPrecio(f.id, periodo) }));
};

export const variacion = (actual, anterior) => {
  if (!Number.isFinite(actual) || !Number.isFinite(anterior) || anterior === 0) return null;
  return (actual - anterior) / Math.abs(anterior);
};

export const mesCerrado = (filas, ahora = new Date()) => {
  const actual = mesActual(ahora);
  const cerrados = filas.filter((f) => f.periodo < actual);
  return { ultimo: cerrados[cerrados.length - 1] ?? null, anterior: cerrados[cerrados.length - 2] ?? null };
};

export const promedio = (valores) => {
  const validos = valores.filter((v) => Number.isFinite(v));
  return validos.length === 0 ? 0 : validos.reduce((a, b) => a + b, 0) / validos.length;
};

export const suma = (filas, campo) => filas.reduce((acc, f) => acc + (Number(f[campo]) || 0), 0);

export const dinero = (valor, decimales = 0) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: decimales, maximumFractionDigits: decimales,
  }).format(Number(valor) || 0);

export const dineroCorto = (valor) => {
  const numero = Number(valor) || 0;
  const absoluto = Math.abs(numero);
  if (absoluto >= 1e6) return `$${(numero / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
  if (absoluto >= 1e3) return `$${Math.round(numero / 1e3)}k`;
  return `$${Math.round(numero)}`;
};

export const numero = (valor, decimales = 0) =>
  new Intl.NumberFormat('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(Number(valor) || 0);
