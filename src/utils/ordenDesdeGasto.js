import { leerNumero } from './numeros';

export const REGISTRO = { NORMAL: 'normal', CON_ORDEN: 'con_orden' };

export const DESTINO_PENDIENTE = { RESUELTA: 'resuelta', SIGUE: 'sigue' };

export const FUERA_DE_ORDEN = 'fuera';

export const LARGO_REPARACION = 100;
export const LARGO_PENDIENTE = 250;

const nuevaClave = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const reparacionBase = () => ({
  pendienteId: null,
  texto: '',
  destino: DESTINO_PENDIENTE.RESUELTA,
  falta: '',
  tipo_mantenimiento: 'Correctivo',
  origen_servicio: 'Interno',
  costo_mano_obra: '',
});

export const reparacionNueva = () => ({ ...reparacionBase(), clave: `nueva-${nuevaClave()}` });

export const reparacionDesdePendiente = (pendiente) => ({
  ...reparacionBase(),
  clave: `pendiente-${pendiente.id}`,
  pendienteId: pendiente.id,
  texto: (pendiente.descripcion || '').slice(0, LARGO_REPARACION),
  falta: pendiente.descripcion || '',
});

export const ordenVacia = (fecha) => ({
  clave: nuevaClave(),
  unidadTipo: 'camion',
  unidadId: '',
  fecha,
  reparaciones: [],
  asignacion: {},
});

export const destinoDeConcepto = (orden, concepto) => {
  if (!concepto.esMantenimiento) return FUERA_DE_ORDEN;
  const elegido = orden.asignacion[concepto.id];
  if (elegido === FUERA_DE_ORDEN) return FUERA_DE_ORDEN;
  if (orden.reparaciones.some((r) => r.clave === elegido)) return elegido;
  return orden.reparaciones[0]?.clave ?? FUERA_DE_ORDEN;
};

const importe = (concepto) => (Number(concepto.precio) || 0) * (Number(concepto.cantidad) || 0);

export const totalDeOrden = (orden, conceptos) =>
  orden.reparaciones.reduce((suma, r) => suma + (Number(r.costo_mano_obra) || 0), 0)
  + conceptos
    .filter((c) => destinoDeConcepto(orden, c) !== FUERA_DE_ORDEN)
    .reduce((suma, c) => suma + importe(c), 0);

export const pendientesDeUnidad = (pendientes, { unidadTipo, unidadId }) =>
  !unidadId ? [] : (pendientes ?? []).filter((p) =>
    p.estatus === 'en_pendientes'
    && p.unidad_tipo === unidadTipo
    && String(unidadTipo === 'caja' ? p.caja_id : p.truck_id) === String(unidadId));

export const faltanteDeOrden = (orden, conceptos) => {
  if (!orden.unidadId) return `Selecciona ${orden.unidadTipo === 'caja' ? 'la caja' : 'el camión'} de la orden de servicio.`;
  if (!orden.fecha) return 'Selecciona la fecha de la orden de servicio.';
  if (orden.reparaciones.length === 0) return 'Elige una reparación pendiente o agrega otra reparación.';
  if (orden.reparaciones.some((r) => !r.texto.trim())) return 'Describe cada reparación de la orden.';
  if (orden.reparaciones.some((r) => leerNumero(r.costo_mano_obra) === null)) return 'Revisa la mano de obra: escribe solo números, por ejemplo 1250.50.';
  if (orden.reparaciones.some((r) => r.destino === DESTINO_PENDIENTE.SIGUE && !r.falta.trim())) {
    return 'Escribe qué falta en las reparaciones que siguen pendientes.';
  }
  const incluidos = conceptos.filter((c) => destinoDeConcepto(orden, c) !== FUERA_DE_ORDEN);
  if (incluidos.length === 0) return 'Al menos un concepto del gasto debe ir en la orden.';
  if (incluidos.some((c) => !String(c.descripcion || '').trim() || !(Number(c.cantidad) > 0))) {
    return 'Los conceptos que van en la orden requieren descripción y cantidad.';
  }
  return null;
};

const sigueAbierta = (reparacion) =>
  Boolean(reparacion.pendienteId) && reparacion.destino === DESTINO_PENDIENTE.SIGUE;

export const serviciosDeOrden = (orden, conceptos, idGasto) =>
  orden.reparaciones.map((reparacion) => {
    const propios = conceptos.filter((c) => destinoDeConcepto(orden, c) === reparacion.clave);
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
    };
  });

export const conceptosDeGasto = (gasto) => (gasto?.detalles ?? []).map((d) => ({
  id: d.id_detalle_gasto,
  descripcion: d.descripcion_articulo || '',
  cantidad: d.cantidad_articulo,
  precio: d.precio_unitario,
  categoria: d.nombre_categoria || null,
  esMantenimiento: d.tipo_gasto === 'Mantenimiento',
}));

export const esGastoDeMantenimiento = (gasto) => conceptosDeGasto(gasto).some((c) => c.esMantenimiento);

export const mapaDeOrdenes = (filas) => {
  const mapa = new Map();
  for (const { id_gasto: idGasto, id_orden: idOrden } of filas ?? []) {
    const llave = String(idGasto);
    mapa.set(llave, [...(mapa.get(llave) ?? []), Number(idOrden)]);
  }
  return mapa;
};
