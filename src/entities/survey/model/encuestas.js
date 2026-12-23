/**
 * Las acciones que piden encuestas. Deben coincidir con `encuestas.evento` y con
 * `ContextoViaje::ESTATUS_POR_EVENTO` en `encuestas.php`.
 *
 * @readonly
 * @enum {string}
 */
export const EVENTO_ENCUESTA = {
  SALIDA_VIAJE: "viaje.salida",
  ALMOST_OVER_VIAJE: "viaje.almost_over",
}

/**
 * Cómo terminó pedir una encuesta para una acción.
 *
 * - `guardada`: se respondió; la acción sigue sin otra confirmación.
 * - `cancelada`: se cerró el formulario; la acción no se hace.
 * - `pendiente`: había encuesta pero a esta persona no le toca; queda en la pantalla.
 * - `sin_encuesta`: no hay encuesta (o el servidor no respondió); todo sigue igual.
 *
 * @readonly
 * @enum {string}
 */
export const RESULTADO_ENCUESTA = {
  GUARDADA: "guardada",
  CANCELADA: "cancelada",
  PENDIENTE: "pendiente",
  SIN_ENCUESTA: "sin_encuesta",
}

/**
 * Zona en la que se muestran las fechas; el servidor las guarda en UTC.
 *
 * @type {string}
 */
export const ZONA_ENCUESTAS = "America/Monterrey"

/**
 * Las encuestas que la persona puede contestar ahora: con permiso, preguntas y alguien a quien calificar.
 *
 * @param {Array.<object>} [encuestas] Lo que devuelve `paraEvento`.
 * @returns {Array.<object>} Las que abren el formulario.
 */
export function encuestasQuePuedeResponder(encuestas = []) {
  return encuestas.filter((e) => e.puede_responder && e.preguntas?.length > 0 && e.sujetos?.length > 0)
}

/**
 * Si una encuesta sin contestar aparece en Pendientes.
 *
 * «Antes del viaje» no: se contesta al dar salida o no se contesta. Sin el campo
 * (servidor viejo) se asume que sí.
 *
 * @param {object} encuesta Una encuesta de `paraEvento` o del catálogo.
 * @returns {boolean} Si genera pendientes.
 */
export function generaPendientes(encuesta) {
  return encuesta?.genera_pendientes !== false
}

/**
 * El resultado cuando no se abre el formulario.
 *
 * @param {Array.<object>} [encuestas] Lo que devuelve `paraEvento`.
 * @returns {string} `pendiente` si alguna que no le toca va a Pendientes; si no, `sin_encuesta`.
 */
export function resultadoSinDialogo(encuestas = []) {
  return encuestas.some(generaPendientes) ? RESULTADO_ENCUESTA.PENDIENTE : RESULTADO_ENCUESTA.SIN_ENCUESTA
}

/**
 * La llave de las respuestas de un calificado en una encuesta.
 *
 * @param {number} encuestaId La encuesta.
 * @param {number} sujetoId El calificado.
 * @returns {string} La llave.
 */
const llave = (encuestaId, sujetoId) => `${encuestaId}:${sujetoId}`

/**
 * La opción elegida en una pregunta, o `null`.
 *
 * @param {object} estado Las respuestas del formulario.
 * @param {number} encuestaId La encuesta.
 * @param {number} sujetoId El calificado.
 * @param {number} preguntaId La pregunta.
 * @returns {?number} El id de la opción.
 */
export function valorElegido(estado, encuestaId, sujetoId, preguntaId) {
  return estado[llave(encuestaId, sujetoId)]?.valores?.[preguntaId] ?? null
}

/**
 * Marca una opción, sin tocar las respuestas de otros calificados.
 *
 * @param {object} estado Las respuestas del formulario.
 * @param {number} encuestaId La encuesta.
 * @param {number} sujetoId El calificado.
 * @param {number} preguntaId La pregunta.
 * @param {number} opcionId La opción elegida.
 * @returns {object} El estado nuevo.
 */
export function elegirValor(estado, encuestaId, sujetoId, preguntaId, opcionId) {
  const k = llave(encuestaId, sujetoId)
  const actual = estado[k] ?? { valores: {}, comentario: "" }
  return { ...estado, [k]: { ...actual, valores: { ...actual.valores, [preguntaId]: opcionId } } }
}

/**
 * El comentario escrito para un calificado.
 *
 * @param {object} estado Las respuestas del formulario.
 * @param {number} encuestaId La encuesta.
 * @param {number} sujetoId El calificado.
 * @returns {string} El comentario, tal cual.
 */
export function comentarioDe(estado, encuestaId, sujetoId) {
  return estado[llave(encuestaId, sujetoId)]?.comentario ?? ""
}

/**
 * Cambia el comentario de un calificado.
 *
 * @param {object} estado Las respuestas del formulario.
 * @param {number} encuestaId La encuesta.
 * @param {number} sujetoId El calificado.
 * @param {string} comentario El texto nuevo.
 * @returns {object} El estado nuevo.
 */
export function cambiarComentario(estado, encuestaId, sujetoId, comentario) {
  const k = llave(encuestaId, sujetoId)
  const actual = estado[k] ?? { valores: {}, comentario: "" }
  return { ...estado, [k]: { ...actual, comentario } }
}

/**
 * Cuántas preguntas faltan, sumando todos los calificados de todas las encuestas.
 *
 * @param {Array.<object>} encuestas Las encuestas del formulario.
 * @param {object} estado Las respuestas del formulario.
 * @returns {number} Las preguntas sin contestar.
 */
export function faltantes(encuestas, estado) {
  return encuestas.reduce(
    (total, e) =>
      total +
      e.sujetos.reduce(
        (porSujeto, s) => porSujeto + e.preguntas.filter((p) => !valorElegido(estado, e.id, s.id, p.id)).length,
        0,
      ),
    0,
  )
}

/**
 * Lo que se manda a `guardar`: un envío por calificado con todas sus respuestas.
 *
 * @param {object} encuesta La encuesta, con `preguntas` y `sujetos`.
 * @param {object} estado Las respuestas del formulario.
 * @returns {Array.<{sujeto_id: number, valores: object, comentario: string}>} Los envíos.
 */
export function armarEnvios(encuesta, estado) {
  return encuesta.sujetos.map((s) => ({
    sujeto_id: s.id,
    valores: Object.fromEntries(encuesta.preguntas.map((p) => [p.id, valorElegido(estado, encuesta.id, s.id, p.id)])),
    comentario: comentarioDe(estado, encuesta.id, s.id).trim(),
  }))
}

/**
 * Una fecha UTC del servidor, en hora de Monterrey.
 *
 * @param {?string} fechaUtc `AAAA-MM-DD HH:MM:SS` en UTC.
 * @param {string} [zona] La zona de destino.
 * @returns {string} La fecha legible, o una raya.
 */
export function fechaUtcLocal(fechaUtc, zona = ZONA_ENCUESTAS) {
  if (!fechaUtc) return "—"
  const fecha = new Date(`${String(fechaUtc).replace(" ", "T")}Z`)
  if (Number.isNaN(fecha.getTime())) return "—"
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: zona,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha)
}

/**
 * Cómo se nombra cada nivel de la escala de 1 a 5.
 *
 * @type {Array.<string>}
 */
export const NIVELES_ESCALA = ["Muy malo", "Malo", "Regular", "Bien", "Muy bien"]

/**
 * El nombre del nivel más cercano a un promedio de 1 a 5.
 *
 * @param {?number} promedio El promedio.
 * @returns {string} Por ejemplo «Bien», o una raya si no hay.
 */
export function etiquetaNivel(promedio) {
  if (promedio === null || promedio === undefined || Number.isNaN(Number(promedio))) return "—"
  const i = Math.min(NIVELES_ESCALA.length - 1, Math.max(0, Math.round(Number(promedio)) - 1))
  return NIVELES_ESCALA[i]
}

/**
 * Los ejes del servidor en la forma de `GraficaRadar`.
 *
 * @param {Array.<{categoria_id: number, categoria: string, promedio: ?number}>} [ejes] Los ejes de `perfil` o `calificaciones`.
 * @returns {Array.<{clave: number, etiqueta: string, valor: ?number}>} Los ejes para la gráfica.
 */
export function ejesParaRadar(ejes = []) {
  return ejes.map((e) => ({ clave: e.categoria_id, etiqueta: e.categoria, valor: e.promedio }))
}

/**
 * Las calificaciones indexadas por calificado.
 *
 * @param {Array.<object>} [calificaciones] Lo que devuelve `calificaciones`.
 * @returns {Map.<number, object>} Por `sujeto_id`.
 */
export function indicePorSujeto(calificaciones = []) {
  return new Map(calificaciones.map((c) => [Number(c.sujeto_id), c]))
}

/**
 * Arma la encuesta del catálogo para responder un solo pendiente.
 *
 * @param {Array.<object>} catalogo Las encuestas activas con sus preguntas.
 * @param {object} pendiente Una fila de `pendientes`.
 * @returns {?object} La encuesta con un solo sujeto, o `null` si ya no está en el catálogo.
 */
export function encuestaParaPendiente(catalogo = [], pendiente) {
  const encuesta = catalogo.find((e) => e.id === pendiente.encuesta_id)
  if (!encuesta) return null
  return {
    ...encuesta,
    puede_responder: pendiente.puede_responder,
    sujetos: [{ id: pendiente.sujeto_id, nombre: pendiente.sujeto }],
  }
}

/**
 * Opciones del filtro de operador: primero los activos y al final las bajas.
 *
 * Sale de la lista de conductores y no de las calificaciones, porque estas solo
 * traen a quien ya tiene un viaje con ambas encuestas contestadas.
 *
 * @param {Array.<object>} conductores Los conductores de `drivers_v2.php` · getInitData.
 * @returns {Array.<{sujeto_id: number, sujeto: string, baja: boolean}>} Las opciones ordenadas.
 */
export function operadoresParaFiltro(conductores = []) {
  return conductores
    .map((c) => {
      const nombre = String(c.nombre ?? "").trim() || `#${c.driver_id}`
      const baja = (c.estado || "Activo") === "Baja"
      return { sujeto_id: Number(c.driver_id), sujeto: baja ? `${nombre} (baja)` : nombre, baja }
    })
    .sort((a, b) => Number(a.baja) - Number(b.baja) || a.sujeto.localeCompare(b.sujeto, "es"))
}
