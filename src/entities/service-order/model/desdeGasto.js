import { leerNumero } from '../../../shared/lib/numeros';

/**
 * Cómo se registra un gasto de Mantenimiento: solo, o junto con su orden de servicio.
 *
 * @type {{NORMAL: string, CON_ORDEN: string}}
 */
export const REGISTRO = { NORMAL: "normal", CON_ORDEN: "con_orden" }

/**
 * Cómo queda una reparación pendiente al meterla en la orden: resuelta sale de la lista; si sigue, se queda con lo que falta.
 *
 * @type {{RESUELTA: string, SIGUE: string}}
 */
export const DESTINO_PENDIENTE = { RESUELTA: "resuelta", SIGUE: "sigue" }

/**
 * El destino de un concepto que se queda solo en el gasto.
 *
 * @type {string}
 */
export const FUERA_DE_ORDEN = "fuera"

/**
 * Lo que cabe en `servicios_orden.tipo_reparacion`.
 *
 * @type {number}
 */
export const LARGO_REPARACION = 100
/**
 * Lo que cabe en `mtto_puntos.descripcion`.
 *
 * @type {number}
 */
export const LARGO_PENDIENTE = 250

const nuevaClave = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`

const reparacionBase = () => ({
  pendienteId: null,
  texto: "",
  destino: DESTINO_PENDIENTE.RESUELTA,
  falta: "",
  tipo_mantenimiento: "Correctivo",
  origen_servicio: "Interno",
  costo_mano_obra: "",
})

/**
 * Una reparación que no estaba en pendientes.
 *
 * @returns {object} La reparación, en blanco.
 */
export const reparacionNueva = () => ({ ...reparacionBase(), clave: `nueva-${nuevaClave()}` })

/**
 * Una reparación de la orden que nace de una pendiente.
 *
 * @param {object} pendiente La reparación pendiente.
 * @returns {object} La reparación, resuelta mientras no se diga otra cosa.
 */
export const reparacionDesdePendiente = (pendiente) => ({
  ...reparacionBase(),
  clave: `pendiente-${pendiente.id}`,
  pendienteId: pendiente.id,
  texto: (pendiente.descripcion || "").slice(0, LARGO_REPARACION),
  falta: pendiente.descripcion || "",
})

/**
 * La orden sin capturar. Su `clave` identifica el intento, para que un reintento no la duplique.
 *
 * @param {string} fecha Fecha inicial, `AAAA-MM-DD`.
 * @returns {object} La orden.
 */
export const ordenVacia = (fecha) => ({
  clave: nuevaClave(),
  unidadTipo: "camion",
  unidadId: "",
  fecha,
  reparaciones: [],
  asignacion: {},
})

/**
 * En qué reparación se usó un concepto.
 *
 * Mientras no se elija, va en la primera. Lo que no es de Mantenimiento nunca entra.
 *
 * @param {object} orden La orden que se arma.
 * @param {object} concepto El concepto del gasto.
 * @returns {string} La clave de la reparación, o `FUERA_DE_ORDEN`.
 */
export const destinoDeConcepto = (orden, concepto) => {
  if (!concepto.esMantenimiento) return FUERA_DE_ORDEN
  const elegido = orden.asignacion[concepto.id]
  if (elegido === FUERA_DE_ORDEN) return FUERA_DE_ORDEN
  if (orden.reparaciones.some((r) => r.clave === elegido)) return elegido
  return orden.reparaciones[0]?.clave ?? FUERA_DE_ORDEN
}

const importe = (concepto) => (Number(concepto.precio) || 0) * (Number(concepto.cantidad) || 0)

/**
 * Lo que suma la orden, en la moneda del ticket.
 *
 * @param {object} orden La orden que se arma.
 * @param {Array.<object>} conceptos Los conceptos del gasto.
 * @returns {number} Mano de obra más conceptos incluidos.
 */
export const totalDeOrden = (orden, conceptos) =>
  orden.reparaciones.reduce((suma, r) => suma + (Number(r.costo_mano_obra) || 0), 0)
  + conceptos
    .filter((c) => destinoDeConcepto(orden, c) !== FUERA_DE_ORDEN)
    .reduce((suma, c) => suma + importe(c), 0)

/**
 * Las reparaciones abiertas de la unidad elegida.
 *
 * @param {Array.<object>} pendientes Todas las pendientes.
 * @param {{unidadTipo: string, unidadId: string}} unidad El camión o la caja.
 * @returns {Array.<object>} Las que se pueden atender.
 */
export const pendientesDeUnidad = (pendientes, { unidadTipo, unidadId }) =>
  !unidadId ? [] : (pendientes ?? []).filter((p) =>
    p.estatus === "en_pendientes"
    && p.unidad_tipo === unidadTipo
    && String(unidadTipo === "caja" ? p.caja_id : p.truck_id) === String(unidadId))

/**
 * Qué falta para poder guardar la orden.
 *
 * @param {object} orden La orden que se arma.
 * @param {Array.<object>} conceptos Los conceptos del gasto.
 * @returns {(string|null)} El motivo, o `null` si está completa.
 */
export const faltanteDeOrden = (orden, conceptos) => {
  if (!orden.unidadId) return `Selecciona ${orden.unidadTipo === "caja" ? "la caja" : "el camión"} de la orden de servicio.`
  if (!orden.fecha) return "Selecciona la fecha de la orden de servicio."
  if (orden.reparaciones.length === 0) return "Elige una reparación pendiente o agrega otra reparación."
  if (orden.reparaciones.some((r) => !r.texto.trim())) return "Describe cada reparación de la orden."
  if (orden.reparaciones.some((r) => leerNumero(r.costo_mano_obra) === null)) return 'Revisa la mano de obra: escribe solo números, por ejemplo 1250.50.';
  if (orden.reparaciones.some((r) => r.destino === DESTINO_PENDIENTE.SIGUE && !r.falta.trim())) {
    return "Escribe qué falta en las reparaciones que siguen pendientes."
  }
  const incluidos = conceptos.filter((c) => destinoDeConcepto(orden, c) !== FUERA_DE_ORDEN)
  if (incluidos.length === 0) return "Al menos un concepto del gasto debe ir en la orden."
  if (incluidos.some((c) => !String(c.descripcion || "").trim() || !(Number(c.cantidad) > 0))) {
    return "Los conceptos que van en la orden requieren descripción y cantidad."
  }
  return null
}

const sigueAbierta = (reparacion) =>
  Boolean(reparacion.pendienteId) && reparacion.destino === DESTINO_PENDIENTE.SIGUE

/**
 * Los servicios como los espera `mtto.php · crearOrden`.
 *
 * `punto_id` cierra la pendiente; `pendiente_sigue` la deja abierta con otro texto.
 *
 * @param {object} orden La orden que se arma.
 * @param {Array.<object>} conceptos Los conceptos del gasto.
 * @param {(string|number)} idGasto El gasto ya guardado.
 * @returns {Array.<object>} Un servicio por reparación.
 */
export const serviciosDeOrden = (orden, conceptos, idGasto) =>
  orden.reparaciones.map((reparacion) => {
    const propios = conceptos.filter((c) => destinoDeConcepto(orden, c) === reparacion.clave)
    return {
      tipo_reparacion: reparacion.texto.trim(),
      tipo_mantenimiento: reparacion.tipo_mantenimiento,
      origen_servicio: reparacion.origen_servicio,
      costo_mano_obra: Number(reparacion.costo_mano_obra) || 0,
      ...(reparacion.pendienteId && !sigueAbierta(reparacion) ? { punto_id: reparacion.pendienteId } : {}),
      ...(sigueAbierta(reparacion)
        ? { pendiente_sigue: { id: reparacion.pendienteId, descripcion: reparacion.falta.trim() } }
        : {}),
      gastos: propios.length === 0 ? [] : [{
        id_gasto: idGasto,
        conceptos: propios.map((c) => ({
          categoria_label: c.categoria || null,
          descripcion: String(c.descripcion).trim(),
          precio_unitario: Number(c.precio) || 0,
          cantidad: Number(c.cantidad) || 0,
        })),
      }],
    }
  })

/**
 * Los conceptos de un gasto ya guardado, con la forma que usa la orden.
 *
 * @param {object} gasto El gasto de la lista.
 * @returns {Array.<object>} Los conceptos.
 */
export const conceptosDeGasto = (gasto) => (gasto?.detalles ?? []).map((d) => ({
  id: d.id_detalle_gasto,
  descripcion: d.descripcion_articulo || "",
  cantidad: d.cantidad_articulo,
  precio: d.precio_unitario,
  categoria: d.nombre_categoria || null,
  esMantenimiento: d.tipo_gasto === "Mantenimiento",
}))

/**
 * Indica si un gasto puede llevar orden de servicio.
 *
 * @param {object} gasto El gasto de la lista.
 * @returns {boolean} `true` si algún concepto es de Mantenimiento.
 */
export const esGastoDeMantenimiento = (gasto) => conceptosDeGasto(gasto).some((c) => c.esMantenimiento)
