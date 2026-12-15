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
