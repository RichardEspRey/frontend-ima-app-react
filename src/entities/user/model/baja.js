/**
 * Las letras mínimas del motivo de una baja.
 *
 * @type {number}
 */
export const MINIMO_MOTIVO = 3

/**
 * El `code` con que `Auth.php#new_login` rechaza una cuenta dada de baja.
 *
 * @type {string}
 */
export const CODIGO_CUENTA_DADA_DE_BAJA = "cuenta_dada_de_baja"

/**
 * Lo que se le dice a alguien cuya cuenta está dada de baja.
 *
 * @type {string}
 */
export const MENSAJE_CUENTA_DADA_DE_BAJA =
  "Tu cuenta está dada de baja. Si crees que es un error, habla con un administrador."

/**
 * Los dos grupos del Gestor de accesos.
 *
 * @readonly
 * @type {Array.<{id: string, etiqueta: string}>}
 */
export const ESTADOS_USUARIO = [
  { id: "activos", etiqueta: "Activos" },
  { id: "bajas", etiqueta: "Dados de baja" },
]

/**
 * Si un usuario es Admin, con el tipo crudo (`type`) o el de la sesión (`tipo_usuario`).
 *
 * @param {object} usuario Fila de `get_users` o usuario de la sesión.
 * @returns {boolean} Si es Admin.
 */
export const esAdmin = (usuario) =>
  String(usuario?.type ?? usuario?.tipo_usuario ?? "").trim().toLowerCase() === "admin"

const activo = (usuario) => Number(usuario?.active) === 1

/**
 * Por qué no se puede dar de baja a alguien, o `null` si sí se puede.
 *
 * Son las mismas reglas que aplica `features.php#dar_de_baja`: solo un Admin,
 * nadie a sí mismo y siempre queda un Admin activo. Aquí sirven para apagar el
 * botón con una explicación; la que manda es la del servidor.
 *
 * @param {object} actor Usuario de la sesión.
 * @param {object} objetivo Usuario a dar de baja.
 * @param {Array.<object>} [usuarios] Todos los usuarios, para contar Admins activos.
 * @returns {string|null} El motivo, o `null`.
 */
export function motivoParaNoDarDeBaja(actor, objetivo, usuarios = []) {
  if (!actor?.id) return "No se sabe quién hace la baja. Cierra sesión y vuelve a entrar."
  if (!esAdmin(actor)) return "Solo un Admin puede dar de baja usuarios."
  if (!objetivo) return "El usuario no existe."
  if (String(actor.id) === String(objetivo.id)) return "No puedes darte de baja a ti mismo."
  if (!activo(objetivo)) return "Ese usuario ya estaba dado de baja."
  if (esAdmin(objetivo) && usuarios.filter((u) => esAdmin(u) && activo(u)).length <= 1) {
    return "Es el último Admin activo; da de alta otro Admin antes."
  }
  return null
}

/**
 * Por qué no se puede reactivar a alguien, o `null` si sí se puede.
 *
 * @param {object} actor Usuario de la sesión.
 * @param {object} objetivo Usuario a reactivar.
 * @returns {string|null} El motivo, o `null`.
 */
export function motivoParaNoReactivar(actor, objetivo) {
  if (!actor?.id) return "No se sabe quién hace el cambio. Cierra sesión y vuelve a entrar."
  if (!esAdmin(actor)) return "Solo un Admin puede reactivar usuarios."
  if (!objetivo) return "El usuario no existe."
  if (activo(objetivo)) return "Ese usuario ya está activo."
  return null
}

/**
 * Si el motivo de una baja trae suficiente texto.
 *
 * @param {string} motivo Lo que se escribió.
 * @returns {boolean} Si se puede guardar.
 */
export const motivoValido = (motivo) => String(motivo ?? "").trim().length >= MINIMO_MOTIVO

/**
 * La fecha de una baja en corto, sin correrla de día por la zona horaria.
 *
 * @param {string} valor `baja_fecha` como la manda MySQL (`AAAA-MM-DD hh:mm:ss`).
 * @returns {string} Por ejemplo «15 dic 2026», o cadena vacía.
 */
export function fechaDeBaja(valor) {
  const partes = String(valor ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!partes) return ""
  const fecha = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]))
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" }).format(fecha)
}

/**
 * «Dado de baja el 15 dic 2026 por Richard», con lo que se sepa.
 *
 * @param {object} usuario Fila de `get_users` con `baja_fecha` y `baja_por_nombre`.
 * @returns {string} El texto.
 */
export function textoDeBaja(usuario) {
  const fecha = fechaDeBaja(usuario?.baja_fecha)
  const quien = String(usuario?.baja_por_nombre ?? "").trim()
  return ["Dado de baja", fecha && `el ${fecha}`, quien && `por ${quien}`].filter(Boolean).join(" ")
}

/**
 * Si `get_user_features` dice que la cuenta de la sesión ya está dada de baja.
 *
 * Solo cuenta cuando el servidor manda `active`: con el `features.php` anterior
 * al 2026-12-15 no viene y la sesión sigue.
 *
 * @param {object} respuesta El cuerpo de `get_user_features`.
 * @returns {boolean} Si hay que cerrar la sesión.
 */
export const sesionDadaDeBaja = (respuesta) =>
  respuesta?.status === "success" && respuesta?.active !== undefined && Number(respuesta.active) === 0
