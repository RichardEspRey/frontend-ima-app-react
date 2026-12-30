import { normalizarTexto } from './texto';

export const reparacionesDeOrdenes = (ordenes) => {
  const unicas = new Map();
  for (const orden of ordenes ?? []) {
    for (const servicio of orden?.servicios ?? []) {
      const texto = String(servicio?.tipo_reparacion ?? '').trim();
      const llave = normalizarTexto(texto);
      if (llave && !unicas.has(llave)) unicas.set(llave, texto);
    }
  }
  return [...unicas.values()].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
};

export const ordenTieneReparacion = (orden, buscado) => {
  const texto = normalizarTexto(buscado);
  if (!texto) return true;
  return (orden?.servicios ?? []).some((servicio) => normalizarTexto(servicio?.tipo_reparacion).includes(texto));
};

export const ORIGENES_SERVICIO = ['Interno', 'Externo'];

export const conOrigenes = (ordenes, origenes) =>
  (ordenes ?? []).map((orden) => ({
    ...orden,
    servicios: (orden?.servicios ?? []).map((servicio) => ({
      ...servicio,
      origen_servicio: servicio.origen_servicio ?? origenes.get(String(servicio.id_servicio)) ?? null,
    })),
  }));

export const ordenTieneOrigen = (orden, origen) => {
  const buscado = normalizarTexto(origen);
  if (!buscado) return true;
  return (orden?.servicios ?? []).some((servicio) => normalizarTexto(servicio?.origen_servicio) === buscado);
};

export const recortarPorReparacion = (orden, buscado) => {
  const texto = normalizarTexto(buscado);
  const servicios = orden?.servicios ?? [];
  if (!texto) return orden;
  const coinciden = servicios.filter((servicio) => normalizarTexto(servicio?.tipo_reparacion).includes(texto));
  if (coinciden.length === 0) return null;
  return { ...orden, servicios: coinciden, servicios_totales: servicios.length };
};

export const totalDeGastos = (gastos) => (gastos ?? []).reduce((suma, gasto) => suma + gasto.conceptos.reduce(
  (sub, c) => sub + (Number(c.precio_unitario) || 0) * (Number(c.cantidad) || 0), 0), 0);

export const gastoIncompleto = (gasto) => !gasto.pais
  || gasto.conceptos.length === 0
  || gasto.conceptos.some((c) => !c.categoria || !c.descripcion.trim() || !(Number(c.cantidad) > 0));

export const detallesDeGastos = (gastos, categorias) => (gastos ?? []).flatMap((gasto) => gasto.conceptos.map((c) => ({
  id_articulo: null,
  tipo_detalle: 'Gasto',
  descripcion: c.descripcion.trim(),
  cantidad: Number(c.cantidad) || 0,
  costo: Number(c.precio_unitario) || 0,
  categoria: categorias.find((una) => String(una.value) === String(c.categoria))?.label ?? null,
  id_gasto: gasto.id_gasto,
})));
