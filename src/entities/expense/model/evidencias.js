/**
 * Qué cambia en la evidencia de un registro al guardar.
 *
 * `quitados` son ids de tickets que ya existen; `nuevos` son archivos elegidos, que pueden
 * reemplazar a uno quitado. Solo se borran ids que de verdad son de este registro, para
 * no pedirle al servidor borrar algo ajeno.
 *
 * @param {object} cambios Lo que la persona marcó.
 * @param {Array.<{id: (string|number)}>} [cambios.tickets] Los tickets del registro.
 * @param {Array.<(string|number)>} [cambios.quitados] Ids marcados para quitar.
 * @param {Array.<{archivo: File}>} [cambios.nuevos] Archivos por subir.
 * @returns {{borrar: Array.<string>, subir: Array.<File>, quedan: number, hayCambios: boolean}} El plan.
 */
export function planDeEvidencias({ tickets = [], quitados = [], nuevos = [] }) {
  const existentes = new Set(tickets.map((t) => String(t.id)))
  const borrar = [...new Set(quitados.map(String))].filter((id) => existentes.has(id))
  return {
    borrar,
    subir: nuevos.map((n) => n.archivo),
    quedan: tickets.length - borrar.length + nuevos.length,
    hayCambios: borrar.length > 0 || nuevos.length > 0,
  }
}

/**
 * Describe un plan de evidencia en palabras, para los mensajes.
 *
 * @param {{borrar: Array, subir: Array}} plan El plan de {@link planDeEvidencias}.
 * @returns {string} Por ejemplo «2 archivos nuevos y 1 archivo quitado».
 */
export function textoDeCambios({ borrar, subir }) {
  const partes = []
  if (subir.length) partes.push(`${subir.length} ${subir.length === 1 ? "archivo nuevo" : "archivos nuevos"}`)
  if (borrar.length) partes.push(`${borrar.length} ${borrar.length === 1 ? "archivo quitado" : "archivos quitados"}`)
  return partes.join(" y ")
}
