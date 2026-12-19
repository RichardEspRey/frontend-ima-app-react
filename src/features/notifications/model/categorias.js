import {
  useDesuscribirInspeccion,
  useDisponiblesInspeccion,
  useSuscribirInspeccion,
  useSuscriptoresInspeccion,
} from "../../../entities/maintenance-point"
import {
  CATEGORIA_AVISO,
  hooksDeAviso,
  useDesuscribir,
  useSuscribir,
  useSuscriptores,
  useUsuariosDisponibles,
} from "../../../entities/notification"

const variablesDeAviso = (persona, usuarioId) => ({ userId: persona.id, usuarioId })

const deAviso = (categoria) => ({ id: categoria, ...hooksDeAviso(categoria), variables: variablesDeAviso })

const deSafety = (categoria, nombre, corto, ejemplo) => ({
  ...deAviso(categoria),
  nombre: `${nombre} pendiente`,
  corto,
  descripcion: `Una vez al día, a las 10:00, con los viajes que siguen sin ${nombre} en Safety General.`,
  ejemplo: { titulo: `${nombre} pendiente`, subtitulo: `${ejemplo} viajes sin ${nombre}` },
})

/**
 * Los avisos de la campana agrupados por pantalla, y cómo se administra quién
 * recibe cada uno.
 *
 * Cada aviso tiene su propia lista de personas: de una misma pantalla salen
 * varios y se asignan por separado. Las consultas viven en endpoints distintos
 * —los BL y los avisos nuevos en `Notifications.php`, las inspecciones con falla
 * en `mtto.php`—, y `variables` traduce a la persona al formato que
 * espera la mutación de cada uno. El ícono y los colores viven en la UI, con la
 * misma `id`.
 *
 * @readonly
 * @type {Array.<{id: string, nombre: string, categorias: Array.<object>}>}
 */
export const SECCIONES_DE_AVISO = [
  {
    id: "viajes",
    nombre: "Viajes",
    categorias: [
      {
        id: "bl",
        nombre: "BL Firmado",
        corto: "BL firmado",
        descripcion: "Cuando se sube el BL firmado de un viaje.",
        ejemplo: { titulo: "BL Firmado", subtitulo: "243-US-88T2-26" },
        useSuscriptores,
        useDisponibles: useUsuariosDisponibles,
        useSuscribir,
        useDesuscribir,
        variables: (persona) => persona.id,
      },
      {
        ...deAviso(CATEGORIA_AVISO.VIAJE_PROGRAMADO),
        nombre: "Viaje programado",
        corto: "Programado",
        descripcion: "Cuando se agrega un viaje a la pestaña Programación de Viajes.",
        ejemplo: { titulo: "Viaje programado", subtitulo: "PALOS GARZA HUB · Camión 10 · Luis Mellado" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.VIAJE_DESPACHO),
        nombre: "Viaje en despacho",
        corto: "En despacho",
        descripcion: "Cuando un viaje entra a Despacho. Dice qué documentos le faltan.",
        ejemplo: { titulo: "Viaje en despacho 266-US-26", subtitulo: "Faltan 1: ORDEN RETIRO" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.VIAJE_DOCUMENTOS),
        nombre: "Documentos en despacho",
        corto: "Documentos",
        descripcion:
          "Cuando se agregan documentos a un viaje en Despacho. Los que entran juntos van en un solo aviso, con los que siguen faltando.",
        ejemplo: { titulo: "2 documentos agregados 264-US-26", subtitulo: "MANIFIESTO, QR MANIFESTO" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.VIAJE_COMENTARIO),
        nombre: "Comentario de viaje",
        corto: "Comentarios",
        descripcion:
          "Cuando alguien escribe o cambia el comentario de una etapa, desde la web o el celular. Los tuyos no te avisan.",
        ejemplo: { titulo: "Comentario nuevo 651-US-26 · Etapa 3", subtitulo: "«Hora de descarga: 9:00-16:00»" },
      },
    ],
  },
  {
    id: "reparaciones",
    nombre: "Reparaciones",
    categorias: [
      {
        id: "inspecciones",
        nombre: "Inspecciones",
        corto: "Con fallas",
        descripcion:
          "Cuando un operador manda una inspección con algo que reparar. Camión y caja avisan por separado.",
        ejemplo: { titulo: "Nueva inspección 238-US-26", subtitulo: "Camión 11 · Alberto Cruz Galindo" },
        useSuscriptores: useSuscriptoresInspeccion,
        useDisponibles: useDisponiblesInspeccion,
        useSuscribir: useSuscribirInspeccion,
        useDesuscribir: useDesuscribirInspeccion,
        variables: variablesDeAviso,
      },
      {
        ...deAviso(CATEGORIA_AVISO.SIN_FALLAS),
        nombre: "Inspecciones sin fallas",
        corto: "Sin fallas",
        descripcion: "Cuando un operador manda una inspección sin nada que reparar, con o sin caja.",
        ejemplo: { titulo: "Inspección sin fallas 257-US-26", subtitulo: "Camión 12 · Jose Luis Valdes" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.SIN_INSPECCION),
        nombre: "Viajes sin inspección",
        corto: "Sin inspección",
        descripcion:
          "Cuando un operador junta más de un viaje sin inspección. Vuelve a avisar cada vez que suma otro.",
        ejemplo: { titulo: "Viajes sin inspección", subtitulo: "Alejandro Zablah Ruiz · 5 viajes" },
      },
    ],
  },
  {
    id: "gastos",
    nombre: "Gastos",
    categorias: [
      {
        ...deAviso(CATEGORIA_AVISO.GASTO_ELIMINACION),
        nombre: "Solicitud para eliminar un gasto",
        corto: "Solicitudes",
        descripcion:
          "Cuando alguien pide eliminar un gasto del Administrador gastos. Solo sirve a quien puede aprobarlas (Admin o permiso «Eliminar gastos»).",
        ejemplo: { titulo: "Solicitud para eliminar el gasto #1702", subtitulo: "AutoZone · 2026-12-17 · 125.50 USD" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.GASTO_ELIMINACION_RESUELTA),
        nombre: "Respuesta a mi solicitud",
        corto: "Respuestas",
        descripcion: "Cuando se aprueba o rechaza una solicitud tuya para eliminar un gasto. A cada quien solo le llegan las suyas.",
        ejemplo: { titulo: "Se eliminó el gasto #1702", subtitulo: "Tu solicitud se aprobó" },
      },
    ],
  },
  {
    id: "diesel",
    nombre: "Diesel",
    categorias: [
      {
        ...deAviso(CATEGORIA_AVISO.DIESEL_STATE),
        nombre: "State pending",
        corto: "State pending",
        descripcion:
          "Una vez al día, a las 10:00, con los estados pendientes acumulados en el administrador de diesel.",
        ejemplo: { titulo: "State pending", subtitulo: "15 estados pendientes en 8 viajes" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.DIESEL_FLEETONE),
        nombre: "Fleet One pending",
        corto: "Fleet One",
        descripcion: "Una vez al día, a las 10:00, con los tickets de Fleet One pendientes acumulados.",
        ejemplo: { titulo: "Fleet One pending", subtitulo: "89 tickets pendientes en 32 viajes" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.VIAJE_SIN_DIESEL),
        nombre: "Viaje sin diesel",
        corto: "Sin diesel",
        descripcion:
          "Cuando un viaje de Estados Unidos pasa de In Transit a Almost Over sin ninguna carga de diesel. Se quita sola al capturar una carga.",
        ejemplo: { titulo: "Viaje sin diesel 287-US-108T2-26", subtitulo: "Camión 10 · Luis Enrique Mellado" },
      },
    ],
  },
  {
    id: "safety",
    nombre: "Safety",
    categorias: [
      deSafety(CATEGORIA_AVISO.SAFETY_LIBRO, "Libro Electrónico", "Libro electrónico", 12),
      deSafety(CATEGORIA_AVISO.SAFETY_DIESEL, "Reporte Diesel", "Reporte diesel", 21),
      deSafety(CATEGORIA_AVISO.SAFETY_PCMILLER, "Reporte PC Miller", "PC Miller", 13),
    ],
  },
  {
    id: "documentos",
    nombre: "Documentos",
    categorias: [
      {
        ...deAviso(CATEGORIA_AVISO.DOC_POR_VENCER),
        nombre: "Documento por vencer",
        corto: "Por vencer",
        descripcion:
          "Cuando a un documento de IMA, Conductores, Camiones o Cajas le falta un mes para vencer. Dice el módulo, el documento y la fecha. No avisa de documentos que no se han subido.",
        ejemplo: { titulo: "Documento por vencer · Fianza", subtitulo: "Cajas · Caja 104" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.DOC_VENCIDO),
        nombre: "Documento vencido",
        corto: "Vencido",
        descripcion:
          "Al día siguiente de que vence un documento de IMA, Conductores, Camiones o Cajas. Dice el módulo, el documento y la fecha. No avisa de documentos que no se han subido.",
        ejemplo: { titulo: "Documento vencido · Licencia (Documento PDF)", subtitulo: "Conductores · Alberto Cruz Galindo" },
      },
      {
        ...deAviso(CATEGORIA_AVISO.DOC_SEMANAL),
        nombre: "Resumen semanal de documentos",
        corto: "Semanal",
        descripcion:
          "Cada lunes a las 10:00, con cuántos documentos están vencidos y por vencer en IMA, Conductores, Camiones y Cajas.",
        ejemplo: { titulo: "Resumen semanal de documentos", subtitulo: "56 vencidos · 8 por vencer" },
      },
    ],
  },
]

const diesel = hooksDeAviso(CATEGORIA_AVISO.DIESEL_STATE)

/**
 * Junta varias listas de personas en una sola, sin repetir y en orden.
 *
 * Ordena por nombre y, entre tocayos —hay dos cuentas «Angelica»—, por usuario.
 *
 * @param {Array.<(Array.<object>|undefined)>} listas Las listas que devolvió el servidor.
 * @returns {Array.<{id: string, name: string, user: string}>} Las personas, una vez cada una.
 *
 * @example
 * unirPersonas([[{ id: "14", name: "Richard" }], [{ id: 14, name: "Richard" }]]) // una sola
 */
export function unirPersonas(listas = []) {
  const porId = new Map()

  for (const persona of listas.flatMap((lista) => lista ?? [])) {
    const id = String(persona.id)
    if (!porId.has(id)) porId.set(id, { id, name: persona.name || "", user: persona.user || "" })
  }

  return [...porId.values()].sort(
    (a, b) =>
      nombreDe(a).localeCompare(nombreDe(b), "es", { sensitivity: "base" }) || a.user.localeCompare(b.user),
  )
}

/**
 * Todas las personas a las que se les puede asignar un aviso.
 *
 * Cada endpoint tiene su propia idea de quién es candidato, así que se juntan
 * los tres: suscritos más disponibles de BL, de inspecciones y de uno de los
 * avisos nuevos, que comparten población entre sí.
 *
 * @returns {{personas: Array.<object>, cargando: boolean}} Las personas y si falta alguna lista.
 */
export function usePersonasDeAvisos() {
  const consultas = [
    useSuscriptores(),
    useUsuariosDisponibles(),
    useSuscriptoresInspeccion(),
    useDisponiblesInspeccion(),
    diesel.useSuscriptores(),
    diesel.useDisponibles(),
  ]

  return {
    personas: unirPersonas(consultas.map((consulta) => consulta.data)),
    cargando: consultas.some((consulta) => consulta.isLoading),
  }
}

/**
 * El valor del filtro de módulo que enseña todos los avisos.
 *
 * @type {string}
 */
export const MODULO_TODOS = "todos"

/**
 * Las secciones que se ven con un filtro de módulo.
 *
 * @param {string} modulo El `id` de una sección, o {@link MODULO_TODOS}.
 * @param {Array.<object>} [secciones] De dónde filtrar.
 * @returns {Array.<object>} La sección pedida, o todas.
 *
 * @example
 * seccionesDeModulo("diesel").map((s) => s.id) // ["diesel"]
 */
export function seccionesDeModulo(modulo, secciones = SECCIONES_DE_AVISO) {
  if (modulo === MODULO_TODOS) return secciones
  const elegidas = secciones.filter((seccion) => seccion.id === modulo)
  return elegidas.length > 0 ? elegidas : secciones
}

/**
 * Las opciones del filtro de módulo, con cuántos avisos tiene cada uno.
 *
 * @param {Array.<object>} [secciones] Las secciones a ofrecer.
 * @returns {Array.<{valor: string, etiqueta: string}>} «Todos» y una opción por módulo.
 */
export function opcionesDeModulo(secciones = SECCIONES_DE_AVISO) {
  const total = secciones.reduce((suma, seccion) => suma + seccion.categorias.length, 0)
  return [
    { valor: MODULO_TODOS, etiqueta: `Todos · ${total}` },
    ...secciones.map((seccion) => ({ valor: seccion.id, etiqueta: `${seccion.nombre} · ${seccion.categorias.length}` })),
  ]
}

/**
 * Todos los avisos en una sola lista, en el orden en que se muestran.
 *
 * @readonly
 * @type {Array.<object>}
 */
export const CATEGORIAS_DE_AVISO = SECCIONES_DE_AVISO.flatMap((seccion) => seccion.categorias)

/**
 * El nombre con el que se conoce a una persona en las listas de avisos.
 *
 * @param {object} persona La persona devuelta por el servidor.
 * @returns {string} Su nombre, su usuario o «Sin nombre».
 */
export const nombreDe = (persona) => persona?.name || persona?.user || "Sin nombre"

/**
 * Filtra a las personas por nombre o usuario.
 *
 * @param {Array.<object>} personas Las candidatas.
 * @param {string} texto Lo que se escribió en el buscador.
 * @returns {Array.<object>} Las que coinciden; todas si el texto está vacío.
 *
 * @example
 * buscarPersonas([{ name: "Max", user: "Max_21028" }], "21028") // [{ name: "Max", ... }]
 */
export function buscarPersonas(personas = [], texto = "") {
  const buscado = texto.trim().toLowerCase()
  if (!buscado) return personas
  return personas.filter(
    (persona) =>
      nombreDe(persona).toLowerCase().includes(buscado) ||
      String(persona.user ?? "").toLowerCase().includes(buscado),
  )
}
