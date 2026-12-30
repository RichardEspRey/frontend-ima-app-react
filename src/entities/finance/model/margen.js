/**
 * Los meses abreviados, como se rotulan en las gráficas.
 *
 * @type {Array.<string>}
 */
export const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

/**
 * Los 12 meses que terminan en el mes de `hoy`, del más viejo al más reciente.
 *
 * @param {Date} [hoy] La fecha de referencia.
 * @returns {Array.<{anio: number, mes: number}>} Los meses, con `mes` de 1 a 12.
 */
export function mesesMoviles(hoy = new Date()) {
  return Array.from({ length: 12 }, (_, i) => {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - (11 - i), 1)
    return { anio: fecha.getFullYear(), mes: fecha.getMonth() + 1 }
  })
}

/**
 * Qué porcentaje es `parte` de `total`, o `null` si no hay total.
 *
 * @param {number} parte La parte.
 * @param {number} total El total.
 * @returns {?number} El porcentaje.
 */
const porcentaje = (parte, total) => (total > 0 ? (parte / total) * 100 : null)

/**
 * Suma los viajes de cada mes por su fecha de creación.
 *
 * Los porcentajes salen de los totales del mes, no del promedio de cada viaje:
 * un viaje chico no pesa lo mismo que uno grande.
 *
 * @param {Array.<object>} viajes Los viajes ya calculados de Margen.
 * @param {Array.<{anio: number, mes: number}>} meses Los meses a mostrar.
 * @returns {Array.<object>} Un renglón por mes, con `etiqueta`, `viajes`, `tarifa`,
 *   `diesel`, `pagoDriver`, `margen`, `pctDiesel` y `pctDriver`.
 */
export function margenPorMes(viajes = [], meses = []) {
  const indice = new Map(meses.map(({ anio, mes }, i) => [`${anio}-${mes}`, i]))

  const renglones = meses.map(({ anio, mes }) => ({
    etiqueta: `${MESES_CORTOS[mes - 1]} ${String(anio).slice(2)}`,
    viajes: 0,
    tarifa: 0,
    diesel: 0,
    pagoDriver: 0,
    margen: 0,
  }))

  for (const viaje of viajes) {
    const [anio, mes] = String(viaje?.creation_date ?? "").split("-").map(Number)
    const i = indice.get(`${anio}-${mes}`)
    if (i === undefined) continue

    const renglon = renglones[i]
    renglon.viajes += 1
    renglon.tarifa += Number(viaje.total_rate ?? 0)
    renglon.diesel += Number(viaje.diesel ?? 0)
    renglon.pagoDriver += Number(viaje.driver_pay ?? 0)
    renglon.margen += Number(viaje.totalMargin ?? 0)
  }

  return renglones.map((renglon) => ({
    ...renglon,
    pctDiesel: porcentaje(renglon.diesel, renglon.tarifa),
    pctDriver: porcentaje(renglon.pagoDriver, renglon.tarifa),
  }))
}

/**
 * Estados escritos completos que se abrevian como los demás.
 *
 * @type {Object.<string, string>}
 */
const NOMBRES_LARGOS = { TEXAS: "TX", TAMAULIPAS: "TAMPS" }

/**
 * El estado de un destino escrito a mano: lo que va después de la última coma, sin
 * puntos y en mayúsculas («Atlanta, GA.» → «GA»). Sin coma usa la última palabra solo
 * si parece abreviatura, para no tomar «Laredo» de «Nuevo Laredo».
 *
 * @param {?string} destino El destino de la etapa.
 * @returns {string} El estado, o cadena vacía si no se reconoce.
 */
export function estadoDeDestino(destino) {
  const texto = String(destino ?? "").trim()
  if (!texto) return ""
  const conComa = texto.includes(",")
  const partes = conComa ? texto.split(",") : texto.split(/\s+/)
  const ultimo = partes[partes.length - 1].replace(/[.\s]/g, "").toUpperCase()
  if (NOMBRES_LARGOS[ultimo]) return NOMBRES_LARGOS[ultimo]
  if (!conComa && ultimo.length > 5) return ""
  return ultimo
}

/**
 * Broker y estado de la etapa Going Up del viaje (hay a lo más una por viaje).
 *
 * @param {Array.<object>} [etapas] Las etapas de `All_finanzas`.
 * @returns {{broker: string, estado: string, destino: string}} Vacíos si no hay Going Up.
 */
export function datosGoingUp(etapas = []) {
  const etapa = etapas.find((e) => e.travel_direction === "Going Up")
  if (!etapa) return { broker: "", estado: "", destino: "" }
  return {
    broker: String(etapa.company_name ?? "").trim(),
    estado: estadoDeDestino(etapa.destination),
    destino: String(etapa.destination ?? "").trim(),
  }
}

/**
 * Las millas prácticas del viaje: la suma de todas sus etapas, vacías incluidas.
 *
 * @param {Array.<object>} [etapas] Las etapas de `All_finanzas`.
 * @returns {number} Las millas.
 */
export function millasPracticasTotales(etapas = []) {
  return etapas.reduce((suma, e) => suma + (Number(e.millas_pcmiller_practicas) || 0), 0)
}

/**
 * Un monto entre las millas, o `null` si el viaje no tiene millas.
 *
 * @param {number} monto El monto.
 * @param {number} millas Las millas.
 * @returns {?number} El monto por milla.
 */
export function porMilla(monto, millas) {
  return millas > 0 ? Number(monto ?? 0) / millas : null
}

/**
 * El monto que se ve en la tabla: el total o, con el switch prendido, por milla.
 *
 * @param {object} viaje El viaje calculado de Margen (con `millasPracticas`).
 * @param {string} campo `total_rate`, `diesel`, `driver_pay` o `totalMargin`.
 * @param {boolean} enMillas Si el switch «Por milla» está prendido.
 * @returns {?number} El monto, o `null` si va por milla y no hay millas.
 */
export function valorMostrado(viaje, campo, enMillas) {
  return enMillas ? porMilla(viaje[campo], viaje.millasPracticas) : Number(viaje[campo] ?? 0)
}

/**
 * Ordena por lo que se ve en la columna; los viajes sin valor van al final.
 *
 * @param {Array.<object>} viajes Los viajes.
 * @param {{campo: ?string, dir: string}} orden Columna y dirección (`asc` o `desc`).
 * @param {boolean} enMillas Si el switch «Por milla» está prendido.
 * @returns {Array.<object>} Una copia ordenada, o la misma lista si no hay orden.
 */
export function ordenarViajes(viajes, orden, enMillas) {
  if (!orden?.campo) return viajes
  const signo = orden.dir === "asc" ? 1 : -1
  return [...viajes].sort((a, b) => {
    const va = valorMostrado(a, orden.campo, enMillas)
    const vb = valorMostrado(b, orden.campo, enMillas)
    if (va === null && vb === null) return 0
    if (va === null) return 1
    if (vb === null) return -1
    return (va - vb) * signo
  })
}

/**
 * El orden tras un clic en un encabezado: mayor a menor, menor a mayor, sin orden.
 *
 * @param {{campo: ?string, dir: string}} actual El orden actual.
 * @param {string} campo La columna del clic.
 * @returns {{campo: ?string, dir: string}} El orden nuevo.
 */
export function siguienteOrden(actual, campo) {
  if (actual?.campo !== campo) return { campo, dir: "desc" }
  if (actual.dir === "desc") return { campo, dir: "asc" }
  return { campo: null, dir: "desc" }
}

/**
 * Los valores distintos de un campo, sin vacíos y en orden; los números, como números.
 *
 * @param {Array.<object>} viajes Los viajes.
 * @param {string} campo El campo.
 * @returns {Array.<string>} Las opciones para un filtro.
 */
export function opcionesUnicas(viajes, campo) {
  return [...new Set(viajes.map((v) => v[campo]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
}
