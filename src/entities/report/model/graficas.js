/**
 * Los rangos que ofrece el selector de historial.
 *
 * @readonly
 * @type {Array.<{valor: number, etiqueta: string}>}
 */
export const RANGOS_HISTORIAL = [
  { valor: 6, etiqueta: "6 meses" },
  { valor: 12, etiqueta: "12 meses" },
]

/**
 * Cómo se agrupa el precio del diesel (`chart_diesel_cost` → `period`).
 *
 * @readonly
 * @type {Array.<{valor: string, etiqueta: string}>}
 */
export const PERIODOS_PRECIO = [
  { valor: "day", etiqueta: "Día" },
  { valor: "week", etiqueta: "Semana" },
  { valor: "month", etiqueta: "Mes" },
]

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

/**
 * Si un periodo es un mes real `YYYY-MM`. Descarta el `0000-00` de los gastos sin fecha.
 *
 * @param {string} periodo El periodo.
 * @returns {boolean} Si es un mes válido.
 */
export const esPeriodoValido = (periodo) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(periodo || ""))

/**
 * El mes corto para los ejes: `2026-01` → `ene 26`.
 *
 * @param {string} periodo Mes `YYYY-MM`.
 * @returns {string} La etiqueta, o el texto tal cual si no es un mes.
 */
export const etiquetaMes = (periodo) => {
  if (!esPeriodoValido(periodo)) return String(periodo || "—")
  const [anio, mes] = periodo.split("-").map(Number)
  return `${MESES_CORTOS[mes - 1]} ${String(anio).slice(-2)}`
}

/**
 * El mes de una fecha como `YYYY-MM`.
 *
 * @param {Date} [ahora] La fecha; hoy si no llega.
 * @returns {string} El mes.
 */
export const mesActual = (ahora = new Date()) =>
  `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}`

/**
 * El primer día del rango de N meses que termina en el mes actual.
 *
 * @param {number} meses Cuántos meses, contando el actual.
 * @param {Date} [ahora] Hoy.
 * @returns {Date} El día 1 del primer mes.
 */
export const inicioDelRango = (meses, ahora = new Date()) => new Date(ahora.getFullYear(), ahora.getMonth() - (meses - 1), 1)

/**
 * Las filas de los últimos N meses del calendario, contando el actual.
 *
 * Va por calendario y no por posición: si a la API le falta un mes, el rango no se recorre.
 *
 * @param {Array.<{periodo: string}>} filas Filas con `periodo`.
 * @param {number} meses Cuántos meses.
 * @param {Date} [ahora] Hoy.
 * @returns {Array.<object>} Las filas dentro del rango.
 */
export const ultimosMeses = (filas, meses, ahora = new Date()) => {
  const desde = mesActual(inicioDelRango(meses, ahora))
  const hasta = mesActual(ahora)
  return filas.filter((f) => esPeriodoValido(f.periodo) && f.periodo >= desde && f.periodo <= hasta)
}

/**
 * Facturado contra cobrado por mes (`chart_finances` y `chart_finances_rts`).
 *
 * Parte lo facturado en cobrado y por cobrar para apilarlo: la barra completa es lo facturado.
 *
 * @param {Array.<object>} [filas] Filas con `periodo`, `total_rate` y `total_paid`.
 * @returns {Array.<{periodo: string, etiqueta: string, facturado: number, cobrado: number, porCobrar: number}>} Los meses en orden.
 */
export const finanzasPorMes = (filas = []) =>
  filas
    .filter((f) => esPeriodoValido(f.periodo))
    .map((f) => {
      const facturado = Number(f.total_rate) || 0
      const cobrado = Number(f.total_paid) || 0
      return {
        periodo: f.periodo,
        etiqueta: etiquetaMes(f.periodo),
        facturado,
        cobrado: Math.min(cobrado, facturado),
        porCobrar: Math.max(facturado - cobrado, 0),
      }
    })
    .sort((a, b) => a.periodo.localeCompare(b.periodo))

/**
 * El gasto de mantenimiento por mes, sin el periodo `0000-00`.
 *
 * @param {Array.<object>} [filas] Filas con `periodo` y `total`.
 * @returns {Array.<{periodo: string, etiqueta: string, total: number}>} Los meses en orden.
 */
export const mantenimientoPorMes = (filas = []) =>
  filas
    .filter((f) => esPeriodoValido(f.periodo))
    .map((f) => ({ periodo: f.periodo, etiqueta: etiquetaMes(f.periodo), total: Number(f.total) || 0 }))
    .sort((a, b) => a.periodo.localeCompare(b.periodo))

/**
 * El diesel por mes desde `chart_diesel_table`: galones, gasto, FleetOne y precio promedio.
 *
 * @param {Array.<object>} [filas] Filas con `anio`, `mes`, `total_galones`, `total_monto`, `total_fleetone` y `avg_cost`.
 * @returns {Array.<object>} Los meses en orden.
 */
export const dieselPorMes = (filas = []) =>
  filas
    .map((f) => {
      const periodo = `${String(f.anio ?? "").trim()}-${String(f.mes ?? "").trim().padStart(2, "0")}`
      return {
        periodo,
        etiqueta: etiquetaMes(periodo),
        galones: Number(f.total_galones) || 0,
        monto: Number(f.total_monto) || 0,
        fleetone: Number(f.total_fleetone) || 0,
        precio: Number(f.avg_cost) || 0,
      }
    })
    .filter((f) => esPeriodoValido(f.periodo))
    .sort((a, b) => a.periodo.localeCompare(b.periodo))

/**
 * La fecha en que empieza un periodo de `chart_diesel_cost`: día, semana ISO (`2026-W07`) o mes.
 *
 * @param {string} id El periodo.
 * @returns {?Date} El inicio del periodo, o `null` si no se entiende.
 */
export const fechaDePeriodo = (id) => {
  const texto = String(id || "")
  const semana = texto.match(/^(\d{4})-W(\d{1,2})$/)
  if (semana) {
    const anio = Number(semana[1])
    const numero = Number(semana[2])
    const cuatroEne = new Date(anio, 0, 4)
    const lunesSemana1 = new Date(anio, 0, 4 - ((cuatroEne.getDay() + 6) % 7))
    return new Date(lunesSemana1.getFullYear(), lunesSemana1.getMonth(), lunesSemana1.getDate() + (numero - 1) * 7)
  }
  const fecha = texto.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/)
  if (fecha) return new Date(Number(fecha[1]), Number(fecha[2]) - 1, Number(fecha[3] || 1))
  return null
}

/**
 * La etiqueta del eje para un periodo de precio.
 *
 * @param {string} id El periodo.
 * @param {string} periodo `day`, `week` o `month`.
 * @returns {string} `9 dic`, `Sem 7` o `dic 26`.
 */
export const etiquetaPeriodoPrecio = (id, periodo) => {
  if (periodo === "month") return etiquetaMes(id)
  if (periodo === "week") return String(id).replace(/^\d{4}-W0?/, "Sem ")
  const fecha = fechaDePeriodo(id)
  return fecha ? `${fecha.getDate()} ${MESES_CORTOS[fecha.getMonth()]}` : String(id)
}

/**
 * El precio por galón dentro del rango, sin periodos en cero.
 *
 * @param {Array.<object>} [filas] Filas con `id`, `x` (galones) y `y` (precio).
 * @param {number} meses Cuántos meses.
 * @param {string} periodo `day`, `week` o `month`.
 * @param {Date} [ahora] Hoy.
 * @returns {Array.<{id: string, fecha: Date, precio: number, galones: number, etiqueta: string}>} Los puntos en orden.
 */
export const preciosEnRango = (filas = [], meses, periodo, ahora = new Date()) => {
  const desde = inicioDelRango(meses, ahora)
  return filas
    .map((f) => ({ id: f.id, fecha: fechaDePeriodo(f.id), precio: Number(f.y) || 0, galones: Number(f.x) || 0 }))
    .filter((f) => f.fecha && f.fecha >= desde && f.precio > 0)
    .sort((a, b) => a.fecha - b.fecha)
    .map((f) => ({ ...f, etiqueta: etiquetaPeriodoPrecio(f.id, periodo) }))
}

/**
 * El cambio relativo de un valor contra otro.
 *
 * @param {number} actual El valor nuevo.
 * @param {number} anterior El valor de antes.
 * @returns {?number} `0.1` para +10 %, o `null` si no se puede calcular.
 */
export const variacion = (actual, anterior) => {
  if (!Number.isFinite(actual) || !Number.isFinite(anterior) || anterior === 0) return null
  return (actual - anterior) / Math.abs(anterior)
}

/**
 * El último mes que ya terminó y el anterior a ese.
 *
 * @param {Array.<{periodo: string}>} filas Los meses en orden.
 * @param {Date} [ahora] Hoy.
 * @returns {{ultimo: ?object, anterior: ?object}} Los dos meses.
 */
export const mesCerrado = (filas, ahora = new Date()) => {
  const actual = mesActual(ahora)
  const cerrados = filas.filter((f) => f.periodo < actual)
  return { ultimo: cerrados[cerrados.length - 1] ?? null, anterior: cerrados[cerrados.length - 2] ?? null }
}

/**
 * El promedio de una lista de números.
 *
 * @param {Array.<number>} valores Los números.
 * @returns {number} El promedio, o 0 si no hay.
 */
export const promedio = (valores) => {
  const validos = valores.filter((v) => Number.isFinite(v))
  return validos.length === 0 ? 0 : validos.reduce((a, b) => a + b, 0) / validos.length
}

/**
 * La suma de un campo en varias filas.
 *
 * @param {Array.<object>} filas Las filas.
 * @param {string} campo El campo a sumar.
 * @returns {number} La suma.
 */
export const suma = (filas, campo) => filas.reduce((acc, f) => acc + (Number(f[campo]) || 0), 0)

/**
 * Un monto en dólares.
 *
 * @param {number} valor El monto.
 * @param {number} [decimales] Cuántos decimales.
 * @returns {string} Por ejemplo `$1,234`.
 */
export const dinero = (valor, decimales = 0) =>
  new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: decimales, maximumFractionDigits: decimales,
  }).format(Number(valor) || 0)

/**
 * Un monto abreviado para los ejes: `$195k`, `$1.5M`.
 *
 * @param {number} valor El monto.
 * @returns {string} El monto corto.
 */
export const dineroCorto = (valor) => {
  const numero = Number(valor) || 0
  const absoluto = Math.abs(numero)
  if (absoluto >= 1e6) return `$${(numero / 1e6).toFixed(1).replace(/\.0$/, "")}M`
  if (absoluto >= 1e3) return `$${Math.round(numero / 1e3)}k`
  return `$${Math.round(numero)}`
}

/**
 * Un número con separador de miles.
 *
 * @param {number} valor El número.
 * @param {number} [decimales] Cuántos decimales.
 * @returns {string} El número formateado.
 */
export const numero = (valor, decimales = 0) =>
  new Intl.NumberFormat("es-MX", { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(Number(valor) || 0)
