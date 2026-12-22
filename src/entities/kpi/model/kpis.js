/**
 * Cómo se lee la meta de un KPI.
 *
 * `MINIMO`: se cumple si el valor llega o pasa la meta (viajes completados).
 * `TOPE`: se cumple si el valor se queda en la meta o debajo (millas vacías).
 *
 * @readonly
 * @enum {string}
 */
export const SENTIDO_KPI = Object.freeze({ MINIMO: "minimo", TOPE: "tope" })

/**
 * Las fechas con las que se decide en qué mes cae un viaje.
 *
 * @readonly
 * @type {Array.<{id: string, nombre: string}>}
 */
export const BASES_FECHA_KPI = Object.freeze([
  Object.freeze({ id: "regreso", nombre: "Fecha de regreso" }),
  Object.freeze({ id: "salida", nombre: "Fecha de salida" }),
])

/**
 * Las fechas de un KPI que fecha cada etapa (`cuenta = "etapas"`).
 *
 * Guardan los mismos valores que `BASES_FECHA_KPI` —la columna `base_fecha` solo
 * admite esos dos—, pero en `kpis.php` 'regreso' es la entrega de la etapa y
 * 'salida' su carga.
 *
 * @readonly
 * @type {Array.<{id: string, nombre: string}>}
 */
export const BASES_FECHA_ETAPA_KPI = Object.freeze([
  Object.freeze({ id: "regreso", nombre: "Fecha de entrega" }),
  Object.freeze({ id: "salida", nombre: "Fecha de carga" }),
])

/**
 * Si un KPI cuenta etapas en lugar de viajes (`kpis.php` → `POR_ETAPA`).
 *
 * @param {object} kpi El KPI con `cuenta`.
 * @returns {boolean} Si cada etapa cae en el mes de su propia fecha.
 */
export const cuentaEtapas = (kpi) => kpi?.cuenta === "etapas"

/**
 * Las fechas que ofrece el selector de un KPI.
 *
 * @param {object} kpi El KPI.
 * @returns {Array.<{id: string, nombre: string}>} `BASES_FECHA_ETAPA_KPI` o `BASES_FECHA_KPI`.
 */
export const basesFechaDe = (kpi) => (cuentaEtapas(kpi) ? BASES_FECHA_ETAPA_KPI : BASES_FECHA_KPI)

/**
 * El estado de un mes frente a la meta.
 *
 * @readonly
 * @enum {string}
 */
export const ESTADO_MES_KPI = Object.freeze({
  CUMPLE: "cumple",
  FALLA: "falla",
  EN_CURSO: "en_curso",
  SIN_META: "sin_meta",
})

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

const partesMes = (mes) => {
  const [anio, numero] = String(mes || "").split("-").map(Number)
  return { anio, indice: numero - 1 }
}

/**
 * El mes abreviado, por ejemplo `"ene 26"`.
 *
 * @param {string} mes El mes como `YYYY-MM`.
 * @returns {string} El mes abreviado, o el texto recibido si no es un mes.
 */
export function mesCorto(mes) {
  const { anio, indice } = partesMes(mes)
  if (!MESES_CORTOS[indice]) return String(mes || "")
  return `${MESES_CORTOS[indice]} ${String(anio).slice(-2)}`
}

/**
 * El mes completo, por ejemplo `"diciembre 2026"`.
 *
 * @param {string} mes El mes como `YYYY-MM`.
 * @returns {string} El mes completo, o el texto recibido si no es un mes.
 */
export function mesLargo(mes) {
  const { anio, indice } = partesMes(mes)
  if (!MESES_LARGOS[indice]) return String(mes || "")
  return `${MESES_LARGOS[indice]} ${anio}`
}

const tieneMeta = (meta) => meta !== null && meta !== undefined && meta !== "" && Number.isFinite(Number(meta))

/**
 * Si un valor cumple la meta según su sentido.
 *
 * @param {number} valor El valor del mes.
 * @param {?number} meta La meta del KPI.
 * @param {string} sentido Un valor de `SENTIDO_KPI`.
 * @returns {?boolean} `null` si no hay meta.
 */
export function cumpleMeta(valor, meta, sentido) {
  if (!tieneMeta(meta)) return null
  return sentido === SENTIDO_KPI.TOPE ? Number(valor) <= Number(meta) : Number(valor) >= Number(meta)
}

/**
 * El estado de un mes. El mes en curso no se marca como fallido mientras aún
 * puede llegar a una meta mínima; con un tope, sí, en cuanto lo pasa.
 *
 * @param {number} valor El valor del mes.
 * @param {?number} meta La meta del KPI.
 * @param {string} sentido Un valor de `SENTIDO_KPI`.
 * @param {boolean} [enCurso] Si es el mes actual.
 * @returns {string} Un valor de `ESTADO_MES_KPI`.
 */
export function estadoMes(valor, meta, sentido, enCurso = false) {
  const cumple = cumpleMeta(valor, meta, sentido)
  if (cumple === null) return ESTADO_MES_KPI.SIN_META
  if (!enCurso) return cumple ? ESTADO_MES_KPI.CUMPLE : ESTADO_MES_KPI.FALLA
  if (sentido === SENTIDO_KPI.TOPE) return cumple ? ESTADO_MES_KPI.EN_CURSO : ESTADO_MES_KPI.FALLA
  return cumple ? ESTADO_MES_KPI.CUMPLE : ESTADO_MES_KPI.EN_CURSO
}

/**
 * Cuántos meses de cada KPI se ven en Inicio (el actual incluido). El Gestor de KPIs
 * muestra los 12 que manda el servidor.
 *
 * @type {number}
 */
export const MESES_EN_INICIO = 5

/**
 * El KPI con solo sus últimos meses, para pintar una serie más corta que la que manda el
 * servidor. El resumen («X de Y meses con la meta cumplida») se calcula sobre esos.
 *
 * @param {object} kpi El KPI con `serie`.
 * @param {number} [cuantos] Cuántos meses dejar; sin número, el KPI tal cual.
 * @returns {object} El KPI, o una copia con la serie recortada.
 */
export function conUltimosMeses(kpi, cuantos) {
  if (!kpi || !Number.isInteger(cuantos) || cuantos <= 0) return kpi
  const serie = kpi.serie ?? []
  return serie.length <= cuantos ? kpi : { ...kpi, serie: serie.slice(-cuantos) }
}

/**
 * La serie de un KPI con el estado de cada mes; el último es el mes en curso.
 *
 * @param {object} kpi El KPI con `serie`, `meta` y `sentido`.
 * @returns {Array.<{mes: string, valor: number, enCurso: boolean, estado: string}>} Los meses.
 */
export function mesesConEstado(kpi) {
  const serie = kpi?.serie ?? []
  return serie.map((m, i) => ({
    ...m,
    enCurso: i === serie.length - 1,
    estado: estadoMes(m.valor, kpi.meta, kpi.sentido, i === serie.length - 1),
  }))
}

/**
 * Lo que muestra la tarjeta de un KPI.
 *
 * @param {object} kpi El KPI con `serie`, `meta` y `sentido`.
 * @returns {{meses: Array, actual: ?object, anterior: ?object, cumplidos: number, evaluados: number}}
 *   Los meses, el actual, el último cerrado y cuántos meses cerrados cumplieron de los que tienen meta.
 */
export function resumenKpi(kpi) {
  const meses = mesesConEstado(kpi)
  const cerrados = meses.filter((m) => !m.enCurso)
  return {
    meses,
    actual: meses[meses.length - 1] ?? null,
    anterior: cerrados[cerrados.length - 1] ?? null,
    cumplidos: cerrados.filter((m) => m.estado === ESTADO_MES_KPI.CUMPLE).length,
    evaluados: cerrados.filter((m) => m.estado !== ESTADO_MES_KPI.SIN_META).length,
  }
}

/**
 * Un valor con separador de miles y los decimales del KPI.
 *
 * @param {number} valor El valor.
 * @param {number} [decimales] Los decimales del KPI (`kpis.decimales`).
 * @returns {string} El valor formateado.
 */
export function formatoValorKpi(valor, decimales = 0) {
  return Number(valor || 0).toLocaleString("es-MX", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
}

/**
 * La meta en palabras: `"Meta 40 viajes"`, `"Máximo 5,000 millas"` o `"Sin meta"`.
 *
 * @param {object} kpi El KPI con `meta`, `sentido` y `unidad`.
 * @returns {string} El texto.
 */
export function textoMeta(kpi) {
  if (!tieneMeta(kpi?.meta)) return "Sin meta"
  const signo = kpi.sentido === SENTIDO_KPI.TOPE ? "Máximo" : "Meta"
  return `${signo} ${formatoValorKpi(kpi.meta, kpi.decimales)} ${kpi.unidad}`
}

/**
 * Si el KPI se calcula sobre viajes y por eso se puede elegir la fecha que decide su mes.
 *
 * @param {object} kpi El KPI con `base_fecha`.
 * @returns {boolean} `false` si `base_fecha` es `null`.
 */
export function usaBaseFecha(kpi) {
  return Boolean(kpi?.base_fecha)
}

/**
 * Agrupa los KPIs por módulo, en el orden en que llegan.
 *
 * @param {Array.<object>} [kpis] Los KPIs con `modulo`.
 * @returns {Array.<{modulo: string, kpis: Array}>} Los grupos; sin módulo cae en «General».
 */
export function agruparPorModulo(kpis = []) {
  const modulos = []
  const porModulo = new Map()
  for (const kpi of kpis) {
    const modulo = kpi.modulo || "General"
    if (!porModulo.has(modulo)) {
      porModulo.set(modulo, [])
      modulos.push(modulo)
    }
    porModulo.get(modulo).push(kpi)
  }
  return modulos.map((modulo) => ({ modulo, kpis: porModulo.get(modulo) }))
}

/**
 * Valida lo que se escribe como meta. Vacío quita la meta.
 *
 * @param {string} texto Lo escrito.
 * @returns {{ok: boolean, meta?: ?number, error?: string}} La meta redondeada a centavos, o el error.
 */
export function validarMeta(texto) {
  const limpio = String(texto ?? "").trim()
  if (limpio === "") return { ok: true, meta: null }
  const numero = Number(limpio)
  if (!Number.isFinite(numero) || numero < 0) return { ok: false, error: "Ingresa un número igual o mayor a 0." }
  return { ok: true, meta: Math.round(numero * 100) / 100 }
}

/**
 * El nombre con el que se muestra a una persona.
 *
 * @param {object} persona Con `name` y `user`.
 * @returns {string} El nombre.
 */
export function nombrePersonaKpi(persona) {
  return persona?.name || persona?.user || "Sin nombre"
}

/**
 * Filtra personas por nombre, usuario o tipo, sin distinguir acentos ni mayúsculas.
 *
 * @param {Array.<object>} personas Las personas.
 * @param {string} texto Lo buscado.
 * @returns {Array.<object>} Las que coinciden.
 */
export function filtrarPersonasKpi(personas, texto) {
  const normalizar = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  const buscado = normalizar(texto).trim()
  if (!buscado) return personas
  return personas.filter((p) => [p.name, p.user, p.type].some((campo) => normalizar(campo).includes(buscado)))
}

/**
 * La fecha base en palabras, para frases como «sin fecha de regreso».
 *
 * @param {?string} base `"regreso"` o `"salida"`.
 * @param {object} [kpi] El KPI; si cuenta etapas, las fechas son de carga y entrega.
 * @returns {string} `"salida"`, `"regreso"`, `"carga"` o `"entrega"`.
 */
export function nombreBaseFecha(base, kpi) {
  if (cuentaEtapas(kpi)) return base === "salida" ? "carga" : "entrega"
  return base === "salida" ? "salida" : "regreso"
}

/**
 * Cómo se explican los viajes que no caen en ningún mes por no tener la fecha base.
 *
 * `sin_fecha` cuenta los viajes completados que se crearon en los 12 meses y no
 * tienen esa fecha (`kpis.php` → `sinFecha`). En un KPI por etapa cuenta las
 * etapas con carga sin fecha de carga ni de entrega (`etapasSinFecha`).
 * En el de diesel por galón (`cuenta = "cargas"`) cuenta las cargas sin Fleet One
 * capturado (`cargasSinFleetOne`), que no entran en el precio.
 *
 * @param {object} kpi El KPI con `sin_fecha` y `base_fecha`.
 * @returns {{corto: string, detalle: string}} El texto de la tarjeta y su explicación.
 */
export function textoSinFecha(kpi) {
  const total = Number(kpi?.sin_fecha) || 0
  const uno = total === 1
  if (kpi?.cuenta === "cargas") {
    return {
      corto: `${total} ${uno ? "carga" : "cargas"} sin Fleet One`,
      detalle: `${uno ? "Una carga de diesel" : `${total} cargas de diesel`} de los últimos 12 meses no ${uno ? "tiene" : "tienen"} capturado lo que cobró Fleet One, así que no ${uno ? "entra" : "entran"} en el precio. Captúralo en Diesel para que cuenten.`,
    }
  }
  if (cuentaEtapas(kpi)) {
    return {
      corto: `${total} ${uno ? "etapa" : "etapas"} sin fecha`,
      detalle: `${uno ? "Una etapa con carga" : `${total} etapas con carga`} de los últimos 12 meses no ${uno ? "tiene" : "tienen"} fecha de carga ni de entrega, así que no ${uno ? "entra" : "entran"} en ninguna barra. Captura la fecha en la etapa para que cuenten.`,
    }
  }
  const fecha = nombreBaseFecha(kpi?.base_fecha, kpi)
  return {
    corto: `${total} ${uno ? "viaje" : "viajes"} sin fecha de ${fecha}`,
    detalle: `${uno ? "Un viaje completado" : `${total} viajes completados`} de los últimos 12 meses no ${uno ? "tiene" : "tienen"} fecha de ${fecha}, así que no ${uno ? "entra" : "entran"} en ninguna barra. Captura la fecha en el viaje para que cuenten.`,
  }
}

/**
 * La meta guardada como texto para el campo del Gestor; vacío si no tiene.
 *
 * @param {object} kpi El KPI con `meta`.
 * @returns {string} La meta escrita.
 */
export function metaComoTexto(kpi) {
  return kpi?.meta === null || kpi?.meta === undefined ? "" : String(kpi.meta)
}

/**
 * El KPI con la meta que se está escribiendo, para la vista previa antes de guardar.
 *
 * @param {object} kpi El KPI.
 * @param {string} texto Lo escrito en el campo de la meta.
 * @returns {object} El KPI con esa meta, o tal cual si lo escrito no es válido.
 */
export function conMetaDeBorrador(kpi, texto) {
  if (!kpi) return kpi
  const validada = validarMeta(texto)
  return validada.ok ? { ...kpi, meta: validada.meta } : kpi
}
