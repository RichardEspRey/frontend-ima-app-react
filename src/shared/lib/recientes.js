import { useMemo, useSyncExternalStore } from "react"

/**
 * Cuántas elecciones se recuerdan por lista.
 *
 * @readonly
 * @type {number}
 */
export const MAXIMO_RECIENTES = 5
/**
 * Con esta cantidad de opciones o menos no se separan las recientes: se ven todas de un vistazo.
 *
 * @readonly
 * @type {number}
 */
export const MINIMO_DE_OPCIONES = 8

let obtenerUsuario = () => null
const oyentes = new Set()

/**
 * Dice de quién son las elecciones. Se llama una vez, al arrancar.
 *
 * @param {object} ajustes La configuración.
 * @param {Function} ajustes.obtenerUsuario Da el id de quien tiene la sesión.
 * @returns {void}
 */
export const configurarRecientes = (ajustes) => {
  obtenerUsuario = ajustes.obtenerUsuario
}

const llave = () => `ima_recientes_${obtenerUsuario() ?? "sin_sesion"}`

const leerTexto = () => {
  try {
    return localStorage.getItem(llave()) || ""
  } catch {
    return ""
  }
}

const interpretar = (texto) => {
  try {
    const guardado = JSON.parse(texto || "{}")
    return { listas: guardado?.listas ?? {}, ultimos: guardado?.ultimos ?? {} }
  } catch {
    return { listas: {}, ultimos: {} }
  }
}

const guardar = (cambiar) => {
  try {
    localStorage.setItem(llave(), JSON.stringify(cambiar(interpretar(leerTexto()))))
  } catch {
    return
  }
  oyentes.forEach((avisar) => avisar())
}

const deLista = (texto, lista) => {
  const valores = interpretar(texto).listas[lista]
  return Array.isArray(valores) ? valores : []
}

/**
 * Las últimas elecciones de una lista, de la más nueva a la más vieja.
 *
 * @param {string} lista Nombre de la lista, por ejemplo `camiones`.
 * @returns {Array.<string>} Los valores.
 */
export const leerRecientes = (lista) => deLista(leerTexto(), lista)

/**
 * Recuerda una elección. Solo se guarda el id, nunca el nombre.
 *
 * @param {string} lista Nombre de la lista.
 * @param {(string|number)} valor Lo elegido.
 * @returns {void}
 */
export const anotarReciente = (lista, valor) => {
  if (valor === undefined || valor === null || valor === "") return
  const nuevo = String(valor)
  guardar((todo) => ({
    ...todo,
    listas: { ...todo.listas, [lista]: [nuevo, ...deLista(leerTexto(), lista).filter((v) => v !== nuevo)].slice(0, MAXIMO_RECIENTES) },
  }))
}

/**
 * El último valor que se guardó de un campo.
 *
 * @param {string} nombre Nombre del campo, por ejemplo `pais_gasto`.
 * @param {Array.<string>} permitidos Los valores que hoy se aceptan.
 * @returns {(string|null)} El valor, o `null` si no hay o ya no se acepta.
 */
export const leerUltimo = (nombre, permitidos) => {
  const valor = interpretar(leerTexto()).ultimos[nombre]
  return permitidos.includes(valor) ? valor : null
}

/**
 * Recuerda el valor de un campo para proponerlo la próxima vez.
 *
 * @param {string} nombre Nombre del campo.
 * @param {string} valor El valor.
 * @returns {void}
 */
export const guardarUltimo = (nombre, valor) => {
  if (!valor) return
  guardar((todo) => ({ ...todo, ultimos: { ...todo.ultimos, [nombre]: valor } }))
}

/**
 * Aparta las opciones recientes de las demás, sin repetirlas.
 *
 * @param {Array.<object>} opciones Opciones `{value, label}`.
 * @param {Array.<string>} valores Lo que da {@link leerRecientes}.
 * @returns {{recientes: Array.<object>, resto: Array.<object>}} Los dos grupos.
 */
export const separarRecientes = (opciones, valores) => {
  if (opciones.length <= MINIMO_DE_OPCIONES) return { recientes: [], resto: opciones }
  const recientes = valores.map((valor) => opciones.find((o) => String(o.value) === valor)).filter(Boolean)
  return { recientes, resto: opciones.filter((o) => !recientes.includes(o)) }
}

const escuchar = (avisar) => {
  oyentes.add(avisar)
  return () => oyentes.delete(avisar)
}

/**
 * {@link separarRecientes} al día con lo último que se eligió.
 *
 * @param {(string|undefined)} lista Nombre de la lista; sin él no se separa nada.
 * @param {Array.<object>} opciones Opciones `{value, label}`.
 * @returns {{recientes: Array.<object>, resto: Array.<object>}} Los dos grupos.
 */
export const useRecientes = (lista, opciones) => {
  const texto = useSyncExternalStore(escuchar, leerTexto)
  return useMemo(
    () => (lista ? separarRecientes(opciones, deLista(texto, lista)) : { recientes: [], resto: opciones }),
    [lista, opciones, texto]
  )
}
