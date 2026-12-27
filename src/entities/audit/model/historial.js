import { horaLocal } from "./bitacora"

/**
 * De qué se puede pedir el historial (`bitacora.php` → `historial`).
 *
 * @readonly
 * @enum {string}
 */
export const ENTIDAD_HISTORIAL = { GASTO: "gasto", VIAJE: "viaje", OPERADOR: "operador" }

/**
 * Permiso que abre el historial; es el mismo de la pantalla Bitácora.
 *
 * @type {string}
 */
export const PERMISO_HISTORIAL = "bitacora_ver"

/**
 * Desde cuándo hay triggers de «antes y después».
 *
 * @type {string}
 */
export const INICIO_BITACORA = "17 de noviembre de 2026"

/**
 * La tabla principal de cada entidad, para no repetir su número en sus propios renglones.
 *
 * @readonly
 */
export const TABLA_RAIZ = {
  [ENTIDAD_HISTORIAL.GASTO]: "gastos",
  [ENTIDAD_HISTORIAL.VIAJE]: "trips",
  [ENTIDAD_HISTORIAL.OPERADOR]: "drivers",
}

const TABLAS = {
  gastos: "Gasto",
  detalles_gasto: "Concepto",
  gastos_documentos: "Archivo del gasto",
  gastos_solicitudes_eliminacion: "Solicitud de eliminación",
  trips: "Viaje",
  trip_stages: "Etapa",
  stage_stops: "Parada",
  trip_stage_invoices: "Factura de etapa",
  trip_payments: "Pago al operador",
  gastos_viaje: "Gasto del viaje",
  gastos_viaje_tickets: "Ticket de gasto del viaje",
  diesel: "Carga de diesel",
  diesel_tickets: "Ticket de diesel",
  pago_trayecto_viaje: "Trayecto MX",
  drivers: "Operador",
  drivers_documents: "Documento del operador",
  status_documents_Drivers: "Estatus de documentos",
}

const CAMPOS = {
  status: "Estatus",
  estatus: "Estatus",
  comments: "Comentarios",
  comentarios: "Comentarios",
  monto: "Monto",
  monto_total: "Monto total",
  cantidad_original: "Cantidad original",
  fecha_gasto: "Fecha del gasto",
  pais: "País",
  moneda: "Moneda",
  tipo_cambio: "Tipo de cambio",
  descripcion: "Descripción",
  descripcion_articulo: "Descripción",
  cantidad_articulo: "Cantidad",
  precio_unitario: "Precio unitario",
  proveedor: "Proveedor",
  deleted_at: "Eliminado el",
  deleted_by: "Eliminado por",
  updated_at: "Actualizado el",
  updated_by: "Actualizado por",
  created_at: "Creado el",
  created_by: "Creado por",
  rate_tarifa: "Tarifa",
  loading_date: "Fecha de carga",
  delivery_date: "Fecha de entrega",
  date_of_departure: "Fecha de salida",
  return_date: "Fecha de regreso",
  driver_id: "Operador",
  truck_id: "Camión",
  caja_id: "Caja",
  galones: "Galones",
  odometro: "Odómetro",
  fleetone: "Fleet One",
  estado: "Estado",
  periodo: "Periodo",
  url_pdf: "Archivo",
  ruta_archivo: "Archivo",
  motivo: "Motivo",
  nota_revision: "Nota",
  fecha_vencimiento: "Vencimiento",
  nombre: "Nombre",
  origin: "Origen",
  destination: "Destino",
  trip_id: "Viaje (número interno)",
  trip_number: "Número de viaje",
  id_register: "Registro (número interno)",
  tipo_gasto: "Tipo de gasto",
  id_gasto: "Gasto (número interno)",
  id_usuario: "Usuario (número interno)",
  user_id: "Usuario (número interno)",
  usermail: "Cuenta",
  password: "Contraseña",
  pass: "Contraseña",
  push_token: "Registro del teléfono",
  warehouse_origin_id: "Bodega de origen",
  warehouse_destination_id: "Bodega de destino",
  travel_direction: "Dirección del viaje",
  company_id: "Compañía",
  millas_pcmiller: "Millas PC*Miler",
  millas_pcmiller_practicas: "Millas prácticas",
  tarifa: "Tarifa",
  etapas: "Etapas",
  contenido: "Observación",
  opcion: "Parte revisada",
  foto: "Foto",
  tipo: "Tipo",
  title: "Título",
  body: "Mensaje",
  _archivos: "Archivos",
}

const VERBO = { I: "Creó", U: "Cambió", D: "Borró" }

/**
 * Cómo le dice la oficina a una tabla.
 *
 * @param {string} tabla Nombre de la tabla.
 * @returns {string} Por ejemplo «Etapa».
 */
export function etiquetaTabla(tabla) {
  return TABLAS[tabla] || String(tabla || "").replace(/_/g, " ")
}

/**
 * Cómo le dice la oficina a una columna; las que no conoce las deja legibles.
 *
 * @param {string} campo Nombre de la columna.
 * @returns {string} Por ejemplo «Comentarios».
 */
export function etiquetaCampo(campo) {
  if (CAMPOS[campo]) return CAMPOS[campo]
  const texto = String(campo || "").replace(/_/g, " ").trim()
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

const leer = (texto) => {
  if (!texto) return null
  if (typeof texto === "object") return texto
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

/**
 * Un valor de la bitácora como texto; lo vacío se dice «vacío».
 *
 * @param {*} valor El valor guardado.
 * @returns {string} El texto.
 */
export function textoDeValor(valor) {
  if (valor === null || valor === undefined || valor === "") return "vacío"
  if (typeof valor === "object") return JSON.stringify(valor)
  return String(valor)
}

/**
 * Quién hizo un cambio, o de dónde vino si no se sabe.
 *
 * @param {object} c El cambio, con `usuario_nombre`, `app` y `archivo`.
 * @returns {string} El nombre, «Desde el celular», «Proceso del sistema» o «Sin usuario».
 */
export function autorDeCambio(c) {
  if (c.usuario_nombre) return c.usuario_nombre
  if (String(c.app || "").toLowerCase().startsWith("movil")) return "Desde el celular"
  if (!c.archivo) return "Proceso del sistema"
  return "Sin usuario"
}

/**
 * Un cambio de la bitácora en palabras: título, y los campos con antes y después (en un
 * cambio) o los datos del registro (en un alta o una baja).
 *
 * @param {object} c El cambio, con `tabla`, `registro_id`, `operacion`, `antes` y `despues`.
 * @param {object} [opciones] Ajustes.
 * @param {string} [opciones.raiz] La tabla principal del historial.
 * @returns {{id: string, operacion: string, titulo: string, campos: Array, datos: Array}} El renglón.
 */
export function describirCambio(c, { raiz } = {}) {
  const antes = leer(c.antes) || {}
  const despues = leer(c.despues) || {}
  const esRaiz = raiz && c.tabla === raiz
  const objeto = esRaiz ? etiquetaTabla(c.tabla) : `${etiquetaTabla(c.tabla)} #${c.registro_id}`
  const elimino = c.operacion === "U" && esRaiz && "deleted_at" in despues && despues.deleted_at
  const verbo = elimino ? "Eliminó" : VERBO[c.operacion] || c.operacion

  if (c.operacion === "U") {
    const campos = Object.keys(despues).map((campo) => ({
      campo,
      etiqueta: etiquetaCampo(campo),
      antes: textoDeValor(antes[campo]),
      despues: textoDeValor(despues[campo]),
    }))
    return { id: String(c.id), operacion: c.operacion, titulo: `${verbo} ${objeto}`, campos, datos: [] }
  }

  const registro = c.operacion === "D" ? antes : despues
  const datos = Object.entries(registro)
    .filter(([, valor]) => valor !== null && valor !== "")
    .map(([campo, valor]) => ({ campo, etiqueta: etiquetaCampo(campo), valor: textoDeValor(valor) }))
  return { id: String(c.id), operacion: c.operacion, titulo: `${verbo} ${objeto}`, campos: [], datos }
}

/**
 * Agrupa los cambios por día en hora de la oficina, en el orden en que llegan (el más nuevo
 * primero).
 *
 * @param {Array.<object>} cambios Los cambios de `historial`.
 * @param {object} [opciones] Ajustes.
 * @param {string} [opciones.raiz] La tabla principal del historial.
 * @returns {Array.<{dia: string, entradas: Array.<object>}>} Los días con sus renglones.
 */
export function agruparHistorial(cambios, { raiz } = {}) {
  const grupos = []
  const porDia = new Map()
  cambios.forEach((c) => {
    const local = horaLocal(c.fecha_utc)
    const [fecha = "", hora = ""] = local.split(" ")
    const [dd, mm, aaaa] = fecha.split("/")
    const dia = aaaa ? `${aaaa}-${mm}-${dd}` : "Sin fecha"
    if (!porDia.has(dia)) {
      const grupo = { dia, entradas: [] }
      porDia.set(dia, grupo)
      grupos.push(grupo)
    }
    porDia.get(dia).entradas.push({ ...describirCambio(c, { raiz }), hora: hora.slice(0, 5), autor: autorDeCambio(c) })
  })
  return grupos
}
