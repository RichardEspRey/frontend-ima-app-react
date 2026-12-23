/**
 * Una fecha de la API como `día/mes/año`.
 *
 * @param {string} valor La fecha, `YYYY-MM-DD` con o sin hora.
 * @returns {string} La fecha corta, o un guion si no hay.
 */
export const fechaCorta = (valor) => {
    if (!valor) return '—';
    const [fecha] = String(valor).split(' ');
    const [anio, mes, dia] = fecha.split('-');
    if (!anio || !mes || !dia) return String(valor);
    return `${Number(dia)}/${Number(mes)}/${anio}`;
};

const SOLO_DIA = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Lee una fecha de la API como un instante **local**.
 *
 * `new Date("2026-12-22")` es medianoche en UTC, que en Monterrey son las 6 p. m.
 * del 21: la fecha se veía un día antes. Un texto con hora ya se lee en local y no
 * cambia.
 *
 * @param {*} valor Una `Date` o el texto de la API, con o sin hora.
 * @returns {(Date|null)} La fecha, o `null` si no hay una válida.
 */
export function leerFecha(valor) {
    if (!valor) return null;
    const dia = typeof valor === 'string' ? SOLO_DIA.exec(valor.trim()) : null;
    if (dia) {
        const [anio, mes, numero] = dia.slice(1).map(Number);
        const local = new Date(anio, mes - 1, numero);
        return local.getFullYear() === anio && local.getMonth() === mes - 1 && local.getDate() === numero ? local : null;
    }
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/**
 * Días de calendario que faltan para una fecha.
 *
 * Compara a medianoche: lo que vence hoy da 0 durante todo el día, no un negativo.
 *
 * @param {*} valor La fecha, con o sin hora.
 * @param {Date} [hoy] Con qué día comparar; por omisión, hoy.
 * @returns {(number|null)} Los días, negativo si ya pasó, o `null` si no hay fecha válida.
 */
export function diasHasta(valor, hoy = new Date()) {
    const fecha = leerFecha(valor);
    if (!fecha) return null;
    const medianoche = (dia) => Date.UTC(dia.getFullYear(), dia.getMonth(), dia.getDate());
    return Math.round((medianoche(fecha) - medianoche(hoy)) / 86400000);
}

/**
 * Cuándo se guardó algo, dicho como se lee: «hoy a las 4:30 p.m.» o «el 22 de diciembre a las…».
 *
 * @param {number} marca El momento, en milisegundos.
 * @param {Date} [ahora] El día de hoy.
 * @returns {string} El texto.
 */
export function momentoDeCopia(marca, ahora = new Date()) {
  const fecha = new Date(marca)
  const hora = fecha.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" })
  if (fecha.toDateString() === ahora.toDateString()) return `hoy a las ${hora}`
  return `el ${fecha.toLocaleDateString("es-MX", { day: "numeric", month: "long" })} a las ${hora}`
}
