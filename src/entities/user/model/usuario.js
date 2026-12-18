import { z } from "zod"
import { normalizarRol, NOMBRE_ROL } from "../../../shared/auth/roles"
import { gestionaAccesos, nombreDeRol } from "./perfil"

/**
 * Valores de `type` que la API acepta al crear o editar un usuario.
 *
 * Son los que existen hoy en `Users_credentials`, no los del catálogo canónico:
 * el backend guarda este campo tal cual, así que mandarle un valor normalizado
 * lo cambiaría en la base. La normalización es **de lectura**, para decidir en el
 * frontend; lo que viaja al servidor es el valor crudo.
 *
 * @readonly
 * @enum {string}
 */
export const TIPO_USUARIO_API = {
  ADMIN: "Admin",
  ADMINISTRATIVO: "Administrativo",
  DRIVER: "Driver",
}

/**
 * Los únicos permisos de la app móvil que se le dan a un usuario tipo Driver.
 *
 * Los demás permisos móviles son de la oficina (administrador de viajes,
 * mapa, gastos…). En producción ningún Driver tenía otro encendido.
 *
 * @readonly
 * @type {Array.<string>}
 */
export const PERMISOS_MOVILES_DE_DRIVER = ["mis_viajes", "mis_pagos"]

/**
 * Los permisos móviles que son interruptor maestro de su módulo.
 *
 * Sin ellos no se ve el módulo en la app móvil, así que en el gestor los demás
 * permisos del mismo módulo cuelgan de ellos, como en el menú de escritorio.
 *
 * @readonly
 * @type {Array.<string>}
 */
export const MAESTROS_MOVILES = ["mobile_viajes_admin"]

/**
 * Los permisos móviles que se pueden administrar para un tipo de usuario.
 *
 * A un Driver solo se le muestran `PERMISOS_MOVILES_DE_DRIVER`; a los demás
 * tipos (Administradores), todos menos esos, que son del operador.
 *
 * @param {Array} permisos Permisos móviles, con `feature_key`.
 * @param {string} tipo Valor crudo de `Users_credentials.type`.
 * @returns {Array} Los permisos que se pueden ver y cambiar.
 */
export function permisosMovilesPara(permisos, tipo) {
  const lista = permisos ?? []
  const esDriver = String(tipo ?? "").trim().toLowerCase() === TIPO_USUARIO_API.DRIVER.toLowerCase()
  const deDriver = (p) => PERMISOS_MOVILES_DE_DRIVER.includes(p.feature_key)
  return lista.filter((p) => (esDriver ? deDriver(p) : !deDriver(p)))
}

/**
 * Encabezado de las pestañas dentro del Administrador de viajes móvil.
 *
 * @readonly
 * @type {string}
 */
export const GRUPO_PESTANAS_MOVILES = "Pestañas del Administrador de Viajes"

/**
 * Encabezado de los permisos avanzados dentro del Administrador de viajes
 * móvil; el mismo nombre que usa el menú de escritorio.
 *
 * @readonly
 * @type {string}
 */
export const GRUPO_AVANZADOS_MOVILES = "Permisos Avanzados"

/**
 * Permisos móviles que van bajo «Permisos Avanzados», como sus pares de
 * escritorio `viajes_invoice_fields` y `view_all_trips`.
 *
 * @readonly
 * @type {Array.<string>}
 */
export const PERMISOS_AVANZADOS_MOVILES = ["mobile_viajes_invoice_fields", "mobile_view_all_trips"]

/**
 * El encabezado bajo el que se muestra un permiso móvil dentro de su módulo.
 *
 * @param {string} featureKey La `feature_key` del permiso.
 * @returns {string|null} `GRUPO_AVANZADOS_MOVILES`, `GRUPO_PESTANAS_MOVILES` o `null` si va suelto.
 */
export function grupoMovil(featureKey) {
  if (PERMISOS_AVANZADOS_MOVILES.includes(featureKey)) return GRUPO_AVANZADOS_MOVILES
  if (String(featureKey ?? "").startsWith("mobile_viajes_tab_")) return GRUPO_PESTANAS_MOVILES
  return null
}

const ORDEN_GRUPOS = [null, GRUPO_PESTANAS_MOVILES, GRUPO_AVANZADOS_MOVILES]

const hojaMovil = (p) => ({ name: p.name, featureKey: p.feature_key, description: p.description || p.feature_key })

const hojaAgrupada = (p) => {
  const group = grupoMovil(p.feature_key)
  return group ? { ...hojaMovil(p), group } : hojaMovil(p)
}

const porGrupo = (a, b) => ORDEN_GRUPOS.indexOf(a.group ?? null) - ORDEN_GRUPOS.indexOf(b.group ?? null)

/**
 * Acomoda los permisos móviles como el árbol del menú de escritorio.
 *
 * Por módulo: si tiene un interruptor maestro (`MAESTROS_MOVILES`), los demás
 * permisos del módulo cuelgan de él, primero los sueltos, luego las pestañas y
 * al final los avanzados, cada bloque con su `group` (ver `grupoMovil`); si
 * tiene uno solo, queda como fila suelta;
 * si tiene varios sin maestro, queda como grupo con encabezado.
 *
 * @param {Array} permisos Permisos móviles, con `feature_key`, `name`, `module` y `description`.
 * @returns {Array.<object>} Nodos con `name`, `featureKey`, `description`, `group`, `subItems` o `isGroupLabel`.
 */
export function arbolMovil(permisos) {
  const modulos = []
  const porModulo = new Map()
  for (const p of permisos ?? []) {
    const modulo = p.module || "General"
    if (!porModulo.has(modulo)) {
      porModulo.set(modulo, [])
      modulos.push(modulo)
    }
    porModulo.get(modulo).push(p)
  }

  return modulos.map((modulo) => {
    const lista = porModulo.get(modulo)
    const maestro = lista.find((p) => MAESTROS_MOVILES.includes(p.feature_key))
    if (maestro) return { ...hojaMovil(maestro), subItems: lista.filter((p) => p !== maestro).map(hojaAgrupada).sort(porGrupo) }
    if (lista.length === 1) return hojaMovil(lista[0])
    return { name: modulo, isGroupLabel: true, subItems: lista.map(hojaMovil) }
  })
}

const idDePhp = z.coerce.string()

/**
 * Usuario del sistema, tal como lo devuelve `features.php` · `get_users`.
 *
 * **No incluye `pass` a propósito.** El endpoint devuelve la contraseña en claro
 * de cada usuario; dejarla fuera del esquema evita que llegue al estado de la
 * aplicación, se pinte por accidente o acabe en un log. No arregla el endpoint
 * —eso es de backend— pero corta la propagación en el frontend.
 */
export const esquemaUsuario = z.object({
  id: idDePhp,
  name: z.string().min(1),
  user: z.string().catch(""),
  type: z.string().catch(""),
  active: z.coerce.number().catch(1),
  correo: z.string().nullable().catch(null),
  fecha_ingreso: z.string().nullable().catch(null),
  gestiona_accesos: z.coerce.number().catch(0),
  driver_id: z
    .union([z.null(), z.undefined(), idDePhp])
    .transform((v) => (v === undefined ? null : v))
    .catch(null),
  baja_fecha: z.string().nullable().catch(null),
  baja_por: z.union([z.null(), idDePhp]).catch(null),
  baja_motivo: z.string().nullable().catch(null),
  baja_por_nombre: z.string().nullable().catch(null),
})

/**
 * Usuario ya validado y normalizado.
 *
 * @typedef {object} Usuario
 * @property {string} id Identificador.
 * @property {string} name Nombre completo.
 * @property {string} user Nombre de acceso.
 * @property {string} type Valor crudo de `Users_credentials.type`.
 * @property {number} active 1 si la cuenta está activa.
 * @property {(string|null)} driver_id Conductor asociado, si el usuario es de tipo Driver.
 * @property {(string|null)} baja_fecha Cuándo se dio de baja (SQL 029), o `null`.
 * @property {(string|null)} baja_por Quién lo dio de baja, o `null`.
 * @property {(string|null)} baja_motivo Por qué, o `null`.
 * @property {(string|null)} baja_por_nombre Nombre de quien lo dio de baja, o `null`.
 * @property {string} rol Rol canónico derivado de `type`.
 * @property {string} nombreRol Nombre del rol canónico.
 * @property {string} rolVisible Administrador, Usuario u Operador, como se le muestra a la oficina.
 */

/**
 * Valida la lista de usuarios y les agrega su rol canónico.
 *
 * @param {Array} filas Lo que vino en la respuesta.
 * @returns {{usuarios: Array.<Usuario>, descartados: number}} Los válidos y cuántos se cayeron.
 */
export function normalizarUsuarios(filas) {
  const usuarios = []
  let descartados = 0

  for (const fila of filas) {
    const resultado = esquemaUsuario.safeParse(fila)
    if (!resultado.success) {
      descartados += 1
      continue
    }
    const rol = normalizarRol(resultado.data.type)
    const rolVisible = nombreDeRol(resultado.data.type, { gestionaAccesos: gestionaAccesos(resultado.data.gestiona_accesos) })
    usuarios.push({ ...resultado.data, rol, nombreRol: NOMBRE_ROL[rol], rolVisible })
  }

  return { usuarios, descartados }
}

/**
 * Indica si un usuario está activo.
 *
 * @param {Usuario} usuario El usuario a evaluar.
 * @returns {boolean} `true` si la cuenta está habilitada.
 */
export const estaActivo = (usuario) => Number(usuario?.active) === 1

/**
 * Valida el formulario de alta o edición de un usuario.
 *
 * `pass` es opcional al editar: vacío significa "no cambiar la contraseña", y el
 * campo solo viaja si trae algo. Al **crear**, en cambio, es obligatorio.
 *
 * @param {object} formulario Datos capturados.
 * @param {object} [opciones] Ajustes de la validación.
 * @param {boolean} [opciones.esAlta=false] Si es un alta y no una edición.
 * @returns {{valido: boolean, mensaje: (string|undefined)}} Resultado de la validación.
 */
export function validarFormularioUsuario(formulario, { esAlta = false } = {}) {
  const requerido = (valor) => String(valor ?? "").trim().length > 0

  if (!requerido(formulario.name)) return { valido: false, mensaje: "El nombre es obligatorio." }
  if (!requerido(formulario.user)) return { valido: false, mensaje: "El usuario es obligatorio." }
  if (!requerido(formulario.type)) return { valido: false, mensaje: "Selecciona el tipo de usuario." }
  if (esAlta && !requerido(formulario.pass)) {
    return { valido: false, mensaje: "La contraseña es obligatoria al crear un usuario." }
  }
  if (formulario.type === TIPO_USUARIO_API.DRIVER && !requerido(formulario.driver_id)) {
    return { valido: false, mensaje: "Selecciona el conductor al que pertenece este acceso." }
  }

  return { valido: true }
}
