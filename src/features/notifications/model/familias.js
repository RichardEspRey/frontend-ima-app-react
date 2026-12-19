/**
 * El nombre de cada tipo de aviso en el resumen de Inicio.
 *
 * Los BL firmados llegan del servidor sin tipo y se publican como `bl`.
 *
 * @readonly
 */
export const TITULO_TIPO_AVISO = {
  bl: "BL firmados",
  programacion: "Programación de viajes",
  despacho: "Despacho",
  documentos: "Documentos de viaje",
  comentario: "Comentarios de viaje",
  inspeccion: "Inspecciones",
  mantenimiento: "Mantenimiento",
  diesel: "Diesel",
  sin_diesel: "Viajes sin diesel",
  solicitud_eliminacion: "Solicitudes para eliminar gastos",
  solicitud_resuelta: "Respuestas a tus solicitudes",
  safety: "Safety",
  doc_vencido: "Documentos vencidos",
  doc_por_vencer: "Documentos por vencer",
  doc_semanal: "Resumen semanal de documentos",
}

/**
 * Las familias de avisos, las mismas secciones del Administrador de notificaciones,
 * con sus tipos en el orden en que se enseñan.
 *
 * @readonly
 * @type {Array.<{id: string, nombre: string, tipos: Array.<string>}>}
 */
export const FAMILIAS_AVISO = [
  { id: "viajes", nombre: "Viajes", tipos: ["bl", "programacion", "despacho", "documentos", "comentario"] },
  { id: "reparaciones", nombre: "Reparaciones", tipos: ["inspeccion", "mantenimiento"] },
  { id: "gastos", nombre: "Gastos", tipos: ["solicitud_eliminacion", "solicitud_resuelta"] },
  { id: "diesel", nombre: "Diesel", tipos: ["diesel", "sin_diesel"] },
  { id: "safety", nombre: "Safety", tipos: ["safety"] },
  { id: "documentos", nombre: "Documentos", tipos: ["doc_vencido", "doc_por_vencer", "doc_semanal"] },
]

const OTROS = { id: "otros", nombre: "Otros avisos" }

/**
 * La familia a la que pertenece un tipo de aviso.
 *
 * @param {string} tipo El tipo.
 * @returns {{id: string, nombre: string}} Su familia, u «Otros avisos» si no tiene.
 */
export const familiaDeTipo = (tipo) => FAMILIAS_AVISO.find((f) => f.tipos.includes(tipo)) ?? OTROS

/**
 * Junta los avisos por familia y, dentro de cada una, por tipo.
 *
 * @param {Array.<{tipo: string, leida: boolean}>} [avisos] Los avisos publicados por la campana.
 * @returns {Array.<{id: string, nombre: string, grupos: Array.<{tipo: string, titulo: string, avisos: Array}>, total: number, sinLeer: number}>}
 *   Solo las familias con avisos, en el orden de `FAMILIAS_AVISO` y «Otros» al final.
 */
export function agruparAvisosPorFamilia(avisos = []) {
  const porTipo = new Map()
  for (const aviso of avisos) {
    if (!porTipo.has(aviso.tipo)) porTipo.set(aviso.tipo, [])
    porTipo.get(aviso.tipo).push(aviso)
  }

  return [...FAMILIAS_AVISO, OTROS]
    .map((familia) => {
      const tipos =
        familia === OTROS
          ? [...porTipo.keys()].filter((t) => familiaDeTipo(t) === OTROS)
          : familia.tipos.filter((t) => porTipo.has(t))
      const grupos = tipos.map((tipo) => ({ tipo, titulo: TITULO_TIPO_AVISO[tipo] || "Otros avisos", avisos: porTipo.get(tipo) }))
      const todos = grupos.flatMap((g) => g.avisos)
      return { id: familia.id, nombre: familia.nombre, grupos, total: todos.length, sinLeer: todos.filter((a) => !a.leida).length }
    })
    .filter((f) => f.grupos.length > 0)
}
