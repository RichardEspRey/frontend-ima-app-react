/**
 * Las iniciales para un avatar: la primera letra de las dos primeras palabras.
 *
 * @param {string} nombre El nombre de la persona.
 * @returns {string} Las iniciales en mayúsculas, o `"?"` si no hay nombre.
 *
 * @example
 * iniciales("richard ramos garza") // "RR"
 */
export function iniciales(nombre) {
  return (
    String(nombre || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte[0].toUpperCase())
      .join("") || "?"
  )
}

const tieneAcceso = (item, permisos, esAdmin, soloConPermiso) => {
  const clave = item.featureKey ?? item.name
  if (soloConPermiso.has(clave)) return permisos?.[clave] === true
  return esAdmin || permisos?.[clave] === true
}

/**
 * Las secciones del menú a las que la persona entra, para «Tus accesos» en Mi perfil.
 *
 * Sigue la misma regla que la barra lateral: lo oculto no cuenta, un administrador
 * entra a todo salvo lo que pide su permiso aparte, y una sección con partes entra
 * a la primera parte que tenga prendida.
 *
 * @param {Array.<object>} menu Las entradas de `menuItemsConfig`.
 * @param {Object.<string, boolean>} permisos Los permisos de la persona.
 * @param {boolean} esAdmin Si es administrador.
 * @param {Set.<string>} [soloConPermiso] Lo que pide su permiso aunque sea administrador.
 * @returns {Array.<{nombre: string, ruta: string, partes: Array.<string>}>} Las secciones.
 */
export function seccionesConAcceso(menu, permisos, esAdmin, soloConPermiso = new Set()) {
  return menu.reduce((acc, item) => {
    if (item.hideInSidebar) return acc
    if (Array.isArray(item.subItems) && item.subItems.length > 0) {
      const subs = item.subItems.filter((sub) => !sub.hideInSidebar && tieneAcceso(sub, permisos, esAdmin, soloConPermiso))
      if (subs.length > 0) acc.push({ nombre: item.name, ruta: subs[0].route, partes: subs.map((sub) => sub.name) })
      return acc
    }
    if (item.route && tieneAcceso(item, permisos, esAdmin, soloConPermiso)) {
      acc.push({ nombre: item.name, ruta: item.route, partes: [] })
    }
    return acc
  }, [])
}

/**
 * Cuántos permisos tiene prendidos la persona.
 *
 * @param {?Object.<string, boolean>} permisos Los permisos.
 * @returns {number} Los que valen `true`.
 */
export function permisosEncendidos(permisos) {
  return Object.values(permisos || {}).filter((valor) => valor === true).length
}

const NOMBRES_VISIBLES = { admin: "Administrador", administrador: "Administrador", driver: "Operador", operador: "Operador" }

/**
 * El nombre del rol que se le muestra a la persona: encabezado, Mi perfil y Gestor de
 * accesos.
 *
 * Como se acordó el 2026-12-17: es «Administrador» el tipo `Admin` y también quien entra
 * al Gestor de accesos (permiso `gestor_accesos_drivers`); el resto del personal es
 * «Usuario» y los conductores «Operador». Es solo de pantalla: no es el rol canónico de
 * `shared/auth/roles` (que decide permisos) ni cambia nada en la base.
 *
 * @param {?string} tipo Valor crudo de `Users_credentials.type`.
 * @param {object} [opciones] Ajustes.
 * @param {boolean} [opciones.gestionaAccesos] Si la persona entra al Gestor de accesos.
 * @returns {string} «Administrador», «Operador» o «Usuario».
 *
 * @example
 * nombreDeRol("Administrativo") // "Usuario"
 * nombreDeRol("Administrativo", { gestionaAccesos: true }) // "Administrador"
 */
export function nombreDeRol(tipo, { gestionaAccesos = false } = {}) {
  const clave = String(tipo ?? "").trim().toLowerCase()
  const rol = NOMBRES_VISIBLES[clave] ?? "Usuario"
  return rol === "Usuario" && gestionaAccesos ? "Administrador" : rol
}

/**
 * Lee el «entra al Gestor de accesos» como venga: `true` de la sesión, o `1`/`"1"` de PHP.
 *
 * @param {*} valor El permiso o la columna `gestiona_accesos`.
 * @returns {boolean} Si lo tiene.
 */
export function gestionaAccesos(valor) {
  return valor === true || valor === 1 || valor === "1"
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

const partesDeFecha = (texto) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(texto ?? ""))
  if (!m) return null
  const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (anio < 1900 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return null
  return { anio, mes, dia }
}

/**
 * Una fecha `YYYY-MM-DD` escrita en español, sin pasar por `Date` (que la correría un
 * día por la zona horaria).
 *
 * @param {?string} texto La fecha como la manda la API.
 * @returns {?string} Por ejemplo «1 de marzo de 2024», o `null` si no hay fecha válida.
 */
export function fechaLarga(texto) {
  const f = partesDeFecha(texto)
  return f ? `${f.dia} de ${MESES[f.mes - 1]} de ${f.anio}` : null
}

/**
 * Cuánto tiempo lleva la persona en IMA desde su fecha de entrada, en años y meses
 * cumplidos.
 *
 * @param {?string} texto La fecha de entrada, `YYYY-MM-DD`.
 * @param {Date} [hoy] La fecha contra la que se mide.
 * @returns {?string} Por ejemplo «2 años y 9 meses», o `null` si no hay fecha o es futura.
 */
export function antiguedad(texto, hoy = new Date()) {
  const f = partesDeFecha(texto)
  if (!f) return null
  let meses = (hoy.getFullYear() - f.anio) * 12 + (hoy.getMonth() + 1 - f.mes)
  if (hoy.getDate() < f.dia) meses -= 1
  if (meses < 0) return null
  if (meses === 0) return "Menos de un mes"
  const anios = Math.floor(meses / 12)
  const resto = meses % 12
  const partes = []
  if (anios > 0) partes.push(`${anios} ${anios === 1 ? "año" : "años"}`)
  if (resto > 0) partes.push(`${resto} ${resto === 1 ? "mes" : "meses"}`)
  return partes.join(" y ")
}
