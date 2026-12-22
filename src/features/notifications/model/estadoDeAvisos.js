/**
 * Cuántos identificadores se conservan como máximo en cada lista. Es el mismo
 * tope que aplica el servidor por persona.
 *
 * @type {number}
 */
export const MAX_GUARDADAS = 2000

/**
 * Cuántos cambios van en cada envío; el servidor acepta hasta 300.
 *
 * @type {number}
 */
export const CAMBIOS_POR_ENVIO = 200

/**
 * El identificador más largo que cabe en la tabla. Los que se pasan se quedan
 * solo en el navegador donde se marcaron.
 *
 * @type {number}
 */
export const LARGO_MAXIMO_ID = 190

/**
 * El evento con el que cualquier pantalla avisa que cambió lo leído o lo
 * quitado, para que la campana lo vuelva a leer sin recargar.
 *
 * @type {string}
 */
export const EVENTO_NOTIFICACIONES_LOCALES = "ima:notificaciones-locales"

/**
 * Dónde guarda el navegador la copia de lo que esta persona ya leyó.
 *
 * Va por persona: en las máquinas de oficina se turnan varias, y sin el
 * identificador una heredaría los avisos leídos de la anterior.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona.
 * @returns {string} La llave de `localStorage`.
 */
export const llaveVistas = (idUsuario) => `notificaciones-vistas-${idUsuario}`

/**
 * Dónde guarda el navegador la copia de las notificaciones quitadas con la ✕.
 *
 * Abrir una notificación solo la da por leída; quitarla la saca de la campana.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona.
 * @returns {string} La llave de `localStorage`.
 */
export const llaveOcultas = (idUsuario) => `notificaciones-ocultas-${idUsuario}`

/**
 * Dónde quedan los cambios que todavía no llegan al servidor.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona.
 * @returns {string} La llave de `localStorage`.
 */
export const llavePendientes = (idUsuario) => `notificaciones-pendientes-${idUsuario}`

const llaveCompartida = (idUsuario) => `notificaciones-compartida-${idUsuario}`

const enMemoria = new Map()

/**
 * Lee un valor del navegador, o de la memoria si el navegador no dejó guardarlo.
 *
 * Nunca lanza: en una ventana privada o con el almacenamiento bloqueado, leer
 * `localStorage` falla, y eso no es motivo para dejar a la persona sin campana.
 *
 * @param {string} llave Dónde se guardó.
 * @param {*} porDefecto Qué devolver si no hay nada.
 * @returns {*} El valor guardado.
 */
function leer(llave, porDefecto) {
  if (enMemoria.has(llave)) return enMemoria.get(llave)
  try {
    return JSON.parse(localStorage.getItem(llave) || "null") ?? porDefecto
  } catch {
    return porDefecto
  }
}

/**
 * Guarda un valor en el navegador y, si no se puede, en memoria.
 *
 * @param {string} llave Dónde guardarlo.
 * @param {*} valor Qué guardar.
 * @returns {void}
 */
function guardar(llave, valor) {
  try {
    localStorage.setItem(llave, JSON.stringify(valor))
    enMemoria.delete(llave)
  } catch {
    enMemoria.set(llave, valor)
  }
}

const leerIds = (llave) => {
  const ids = leer(llave, [])
  return new Set(Array.isArray(ids) ? ids.map(String) : [])
}

/**
 * Lo que la persona tiene leído y quitado, según la copia de este navegador.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona.
 * @returns {{vistas: Set.<string>, ocultas: Set.<string>}} Los identificadores.
 */
export function leerEstado(idUsuario) {
  return { vistas: leerIds(llaveVistas(idUsuario)), ocultas: leerIds(llaveOcultas(idUsuario)) }
}

const guardarEstado = (idUsuario, { vistas, ocultas }) => {
  guardar(llaveVistas(idUsuario), [...vistas].slice(-MAX_GUARDADAS))
  guardar(llaveOcultas(idUsuario), [...ocultas].slice(-MAX_GUARDADAS))
}

/**
 * Los cambios que todavía no llegan al servidor.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona.
 * @returns {object} Por identificador, `leido` u `oculto` en 0 o 1.
 */
export function leerPendientes(idUsuario) {
  const pendientes = leer(llavePendientes(idUsuario), {})
  return pendientes && typeof pendientes === "object" && !Array.isArray(pendientes) ? { ...pendientes } : {}
}

const guardarPendientes = (idUsuario, pendientes) =>
  guardar(llavePendientes(idUsuario), Object.fromEntries(Object.entries(pendientes).slice(-MAX_GUARDADAS)))

const mismosIds = (a, b) => a.size === b.size && [...a].every((id) => b.has(id))

/**
 * Dice si dos estados traen lo mismo, para no repintar la campana sin motivo.
 *
 * @param {{vistas: Set.<string>, ocultas: Set.<string>}} a Un estado.
 * @param {{vistas: Set.<string>, ocultas: Set.<string>}} b El otro.
 * @returns {boolean} Verdadero si coinciden.
 */
export const mismoEstado = (a, b) => mismosIds(a.vistas, b.vistas) && mismosIds(a.ocultas, b.ocultas)

/**
 * Aplica cambios sobre un estado sin modificar el original.
 *
 * Leído nunca se deshace; quitado sí.
 *
 * @param {{vistas: Set.<string>, ocultas: Set.<string>}} estado De dónde se parte.
 * @param {object} cambios Por identificador, `leido` u `oculto` en 0 o 1.
 * @returns {{vistas: Set.<string>, ocultas: Set.<string>}} El estado nuevo.
 *
 * @example
 * aplicarCambios({ vistas: new Set(), ocultas: new Set(["a"]) }, { a: { oculto: 0 } }).ocultas.size // 0
 */
export function aplicarCambios({ vistas, ocultas }, cambios) {
  const estado = { vistas: new Set(vistas), ocultas: new Set(ocultas) }
  Object.entries(cambios).forEach(([id, cambio]) => {
    if (cambio.leido) estado.vistas.add(id)
    if (cambio.oculto === 1) estado.ocultas.add(id)
    if (cambio.oculto === 0) estado.ocultas.delete(id)
  })
  return estado
}

/**
 * Anota un cambio: se ve enseguida en este navegador y queda por enviar.
 *
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @param {Iterable.<(string|number)>} ids A qué avisos.
 * @param {object} cambio `{ leido: 1 }`, `{ oculto: 1 }` u `{ oculto: 0 }`.
 * @returns {void}
 */
export function registrarCambios(idUsuario, ids, cambio) {
  const cambios = Object.fromEntries([...ids].map((id) => [String(id), cambio]))
  if (Object.keys(cambios).length === 0) return
  guardarEstado(idUsuario, aplicarCambios(leerEstado(idUsuario), cambios))

  const pendientes = leerPendientes(idUsuario)
  Object.keys(cambios)
    .filter((id) => id.length <= LARGO_MAXIMO_ID)
    .forEach((id) => {
      pendientes[id] = { ...pendientes[id], ...cambio }
    })
  guardarPendientes(idUsuario, pendientes)
}

/**
 * Cuántas notificaciones tiene quitadas la persona.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona.
 * @returns {number} Cuántas hay guardadas como quitadas.
 */
export function contarOcultas(idUsuario) {
  return leerEstado(idUsuario).ocultas.size
}

/**
 * Devuelve a la campana todas las notificaciones que la persona quitó.
 *
 * @param {(string|number)} [idUsuario] Identificador de la persona.
 * @returns {void}
 */
export function restaurarOcultas(idUsuario) {
  registrarCambios(idUsuario, leerEstado(idUsuario).ocultas, { oculto: 0 })
  window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES_LOCALES))
}

/**
 * La primera vez que un navegador se conecta, pone por enviar lo que ya tenía
 * marcado, para que nadie empiece de cero.
 *
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @returns {void}
 */
function prepararPrimeraVez(idUsuario) {
  if (leer(llaveCompartida(idUsuario), false)) return
  const { vistas, ocultas } = leerEstado(idUsuario)
  const previos = {}
  vistas.forEach((id) => {
    previos[id] = { leido: 1 }
  })
  ocultas.forEach((id) => {
    previos[id] = { ...previos[id], oculto: 1 }
  })
  const pendientes = leerPendientes(idUsuario)
  Object.entries(previos)
    .filter(([id]) => id.length <= LARGO_MAXIMO_ID)
    .forEach(([id, cambio]) => {
      pendientes[id] = { ...cambio, ...pendientes[id] }
    })
  guardarPendientes(idUsuario, pendientes)
}

/**
 * Quita de los pendientes lo que ya llegó, salvo lo que cambió mientras viajaba.
 *
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @param {Array.<Array>} enviados Pares de identificador y cambio.
 * @returns {void}
 */
function quitarEnviados(idUsuario, enviados) {
  const pendientes = leerPendientes(idUsuario)
  enviados.forEach(([id, cambio]) => {
    if (JSON.stringify(pendientes[id]) === JSON.stringify(cambio)) delete pendientes[id]
  })
  guardarPendientes(idUsuario, pendientes)
}

/**
 * Envía lo pendiente y trae lo guardado en la cuenta.
 *
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @param {{obtener: Function, enviar: Function}} api Las dos llamadas al servidor.
 * @returns {Promise.<void>} Se cumple cuando la copia del navegador quedó al día.
 */
async function sincronizar(idUsuario, { obtener, enviar }) {
  prepararPrimeraVez(idUsuario)
  const porEnviar = Object.entries(leerPendientes(idUsuario))
  for (let i = 0; i < porEnviar.length; i += CAMBIOS_POR_ENVIO) {
    const lote = porEnviar.slice(i, i + CAMBIOS_POR_ENVIO)
    await enviar(idUsuario, lote.map(([id, cambio]) => ({ id, ...cambio })))
    quitarEnviados(idUsuario, lote)
  }
  guardar(llaveCompartida(idUsuario), true)

  const { leidos, ocultos } = await obtener(idUsuario)
  const local = leerEstado(idUsuario)
  const soloDeAqui = (ids) => [...ids].filter((id) => id.length > LARGO_MAXIMO_ID)
  const delServidor = {
    vistas: new Set([...soloDeAqui(local.vistas), ...leidos.map(String)]),
    ocultas: new Set([...soloDeAqui(local.ocultas), ...ocultos.map(String)]),
  }
  guardarEstado(idUsuario, aplicarCambios(delServidor, leerPendientes(idUsuario)))
}

let cola = Promise.resolve()

/**
 * Pone al día lo leído y lo quitado con la cuenta de la persona.
 *
 * Va en fila: dos llamadas seguidas no se enciman. No lanza; si algo falla, lo
 * pendiente se queda en el navegador y se envía la próxima vez.
 *
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @param {{obtener: Function, enviar: Function}} api Las dos llamadas al servidor.
 * @returns {Promise.<boolean>} Verdadero si quedó al día.
 */
export function sincronizarEstado(idUsuario, api) {
  const turno = cola
    .then(() => sincronizar(idUsuario, api))
    .then(
      () => true,
      () => false,
    )
  cola = turno
  return turno
}
