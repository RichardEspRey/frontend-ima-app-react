import { diasHasta, leerFecha } from "../../../shared/lib/fechas"

/**
 * Un eje del vehículo y las posiciones que lleva de cada lado.
 *
 * @typedef {object} Eje
 * @property {string} nombre Cómo se le dice en el taller.
 * @property {Array.<number>} izq Posiciones del lado del conductor, de afuera hacia adentro.
 * @property {Array.<number>} der Posiciones del lado del copiloto, de adentro hacia afuera.
 */

/**
 * Lo que se sabe de una llanta.
 *
 * @typedef {object} Llanta
 * @property {string} [fecha] Día del último cambio, `AAAA-MM-DD`.
 * @property {number} [millas] Millas recorridas desde ese cambio.
 * @property {string} [marca] La marca que se puso.
 */

/**
 * Una unidad con sus llantas.
 *
 * @typedef {object} UnidadConLlantas
 * @property {string} id Identificador de la unidad.
 * @property {number} unidad_id El camión o la caja en la base.
 * @property {string} unidad Número económico.
 * @property {string} tipo Una llave de `ESQUEMAS`: `camion` o `caja`.
 * @property {object} llantas Un {@link Llanta} por número de posición.
 */

/**
 * Cómo van acomodadas las llantas de cada tipo de unidad, del frente hacia atrás.
 * El servidor tiene el mismo esquema para revisar cada cambio: si uno cambia, el otro también.
 *
 * @readonly
 */
export const ESQUEMAS = {
  camion: {
    nombre: "Camión",
    segmentos: [
      { forma: "cabina", ejes: [{ nombre: "Dirección", izq: [1], der: [2] }] },
      {
        forma: "trasera",
        ejes: [
          { nombre: "Tracción 1", izq: [3, 4], der: [5, 6] },
          { nombre: "Tracción 2", izq: [7, 8], der: [9, 10] },
        ],
      },
    ],
  },
  caja: {
    nombre: "Caja",
    segmentos: [
      {
        forma: "caja",
        relleno: 140,
        ejes: [
          { nombre: "Eje 1", izq: [1, 2], der: [3, 4] },
          { nombre: "Eje 2", izq: [5, 6], der: [7, 8] },
        ],
      },
    ],
  },
}

/**
 * Millas desde las que una llanta pide atención y desde las que toca cambiarla.
 *
 * @readonly
 * @enum {number}
 */
export const UMBRAL_MILLAS = { ALERTA: 60000, CRITICO: 90000 }

/**
 * Los estados de una llanta.
 *
 * @readonly
 * @enum {string}
 */
export const ESTADO_LLANTA = {
  EN_RANGO: "ok",
  PROXIMA: "alerta",
  POR_CAMBIAR: "critico",
  SIN_REGISTRO: "sin-dato",
}

const DE_PEOR_A_MEJOR = [ESTADO_LLANTA.POR_CAMBIAR, ESTADO_LLANTA.PROXIMA, ESTADO_LLANTA.SIN_REGISTRO]

const numeroDeMillas = (millas) => {
  if (millas === null || millas === undefined || millas === "") return null
  const numero = Number(millas)
  return Number.isFinite(numero) ? numero : null
}

/**
 * Las posiciones que lleva un tipo de unidad, en orden.
 *
 * @param {string} tipo Una llave de `ESQUEMAS`.
 * @returns {Array.<number>} Los números de posición; vacío si el tipo no existe.
 */
export const posicionesDe = (tipo) =>
  (ESQUEMAS[tipo]?.segmentos ?? [])
    .flatMap((segmento) => segmento.ejes.flatMap((eje) => [...eje.izq, ...eje.der]))
    .sort((a, b) => a - b)

/**
 * El estado de una llanta según sus millas.
 *
 * Sin millas no se supone que está bien: se dice que falta el registro.
 *
 * @param {Llanta} [llanta] La llanta.
 * @returns {string} Un valor de `ESTADO_LLANTA`.
 */
export function estadoLlanta(llanta) {
  const millas = numeroDeMillas(llanta?.millas)
  if (millas === null) return ESTADO_LLANTA.SIN_REGISTRO
  if (millas >= UMBRAL_MILLAS.CRITICO) return ESTADO_LLANTA.POR_CAMBIAR
  if (millas >= UMBRAL_MILLAS.ALERTA) return ESTADO_LLANTA.PROXIMA
  return ESTADO_LLANTA.EN_RANGO
}

/**
 * Días de calendario desde el último cambio.
 *
 * @param {string} fecha Día del cambio.
 * @param {Date} [hoy] Con qué día comparar; por omisión, hoy.
 * @returns {(number|null)} Los días, o `null` si no hay fecha.
 */
export function diasDeUso(fecha, hoy = new Date()) {
  const faltan = diasHasta(fecha, hoy)
  return faltan === null ? null : Math.max(0, 0 - faltan)
}

/**
 * Las millas para leerse: «66,750 mi».
 *
 * @param {*} millas Las millas.
 * @returns {string} El texto, o una raya si no hay dato.
 */
export function formatoMillas(millas) {
  const numero = numeroDeMillas(millas)
  return numero === null ? "—" : `${new Intl.NumberFormat("en-US").format(Math.round(numero))} mi`
}

/**
 * El día del cambio para leerse: «08 mar 2026».
 *
 * @param {string} fecha Día del cambio.
 * @returns {string} El texto, o una raya si no hay fecha.
 */
export const formatoFechaCambio = (fecha) =>
  leerFecha(fecha)?.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) ?? "—"

/**
 * La llanta que lleva más tiempo sin cambiarse.
 *
 * @param {UnidadConLlantas} unidad La unidad.
 * @returns {(object|null)} La llanta con su `posicion`, o `null` si ninguna tiene fecha.
 */
export const cambioMasAntiguo = (unidad) =>
  posicionesDe(unidad?.tipo)
    .map((posicion) => ({ posicion, ...unidad.llantas?.[posicion] }))
    .filter((llanta) => leerFecha(llanta.fecha))
    .sort((a, b) => leerFecha(a.fecha) - leerFecha(b.fecha))[0] ?? null

/**
 * El estado de la unidad: el de su peor llanta, y cuántas están así.
 *
 * No sale de la llanta más antigua: una más nueva puede llevar más millas, y la
 * unidad se veía «En rango» con una llanta ya pasada.
 *
 * @param {UnidadConLlantas} unidad La unidad.
 * @returns {{estado: string, cantidad: number}} El estado y cuántas llantas lo tienen.
 */
export function estadoUnidad(unidad) {
  const estados = posicionesDe(unidad?.tipo).map((posicion) => estadoLlanta(unidad.llantas?.[posicion]))
  const estado = DE_PEOR_A_MEJOR.find((posible) => estados.includes(posible)) ?? ESTADO_LLANTA.EN_RANGO
  return { estado, cantidad: estados.filter((uno) => uno === estado).length }
}

/**
 * Un renglón por unidad, con la del cambio más antiguo primero.
 *
 * Las que no tienen ninguna fecha van arriba: son las que hay que capturar.
 *
 * @param {Array.<UnidadConLlantas>} unidades Las unidades.
 * @returns {Array.<object>} `{id, unidad, antiguo, estado, cantidad}` por unidad.
 */
export const filasDeLlantas = (unidades) =>
  unidades
    .map((unidad) => ({ id: unidad.id, unidad, antiguo: cambioMasAntiguo(unidad), ...estadoUnidad(unidad) }))
    .sort((a, b) => (a.antiguo?.fecha ?? "").localeCompare(b.antiguo?.fecha ?? ""))

/**
 * Qué se puede cambiar de una vez, con lo que se le dice a quien lo registra.
 *
 * @readonly
 */
export const TIPOS_CAMBIO = [
  { valor: "llanta", etiqueta: "Una llanta", ayuda: "Toca la llanta que se cambió." },
  { valor: "yoyo", etiqueta: "Yoyo", ayuda: "Toca una llanta: se marca su par (yoyo)." },
  { valor: "eje", etiqueta: "Eje completo", ayuda: "Toca una llanta: se marca toda la línea del eje." },
]

/**
 * Las posiciones que se marcan al tocar una llanta.
 *
 * El yoyo es el par del mismo lado. En el eje de dirección hay una sola llanta por
 * lado, y ahí el yoyo es L1 y L2, igual que el eje.
 *
 * @param {string} tipoUnidad Una llave de `ESQUEMAS`.
 * @param {string} tipoCambio El `valor` de uno de `TIPOS_CAMBIO`.
 * @param {number} posicion La llanta que se tocó.
 * @returns {Array.<number>} Las posiciones, en orden.
 */
export function grupoDeLlanta(tipoUnidad, tipoCambio, posicion) {
  if (tipoCambio === "llanta") return [posicion]
  const eje = (ESQUEMAS[tipoUnidad]?.segmentos ?? [])
    .flatMap((segmento) => segmento.ejes)
    .find((uno) => uno.izq.includes(posicion) || uno.der.includes(posicion))
  if (!eje) return [posicion]
  if (tipoCambio === "eje" || eje.izq.length === 1) return [...eje.izq, ...eje.der].sort((a, b) => a - b)
  return eje.izq.includes(posicion) ? [...eje.izq] : [...eje.der]
}
