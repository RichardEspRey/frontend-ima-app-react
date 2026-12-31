import { describe, expect, it } from 'vitest';
import {
  DESTINO_PENDIENTE, FUERA_DE_ORDEN, conceptosDeGasto, destinoDeConcepto, esGastoDeMantenimiento, faltanteDeOrden,
  mapaDeOrdenes, ordenVacia, pendientesDeUnidad, reparacionDesdePendiente, reparacionNueva, serviciosDeOrden, totalDeOrden,
} from '../ordenDesdeGasto';

const pendiente = { id: '49', descripcion: 'Cambiar balatas de los dos lados', estatus: 'en_pendientes', unidad_tipo: 'camion', truck_id: '9', caja_id: null };
const balatas = { id: 1, descripcion: 'Balatas', cantidad: '2', precio: '100', categoria: 'Refacciones', esMantenimiento: true };
const comida = { id: 2, descripcion: 'Comida', cantidad: '1', precio: '50', categoria: null, esMantenimiento: false };
const armar = (reparaciones, extra = {}) => ({ ...ordenVacia('2026-12-23'), unidadId: '9', reparaciones, ...extra });

describe('ordenDesdeGasto', () => {
  it('asigna los conceptos de mantenimiento a la primera reparación y deja fuera los demás', () => {
    const orden = armar([reparacionDesdePendiente(pendiente), reparacionNueva()]);
    expect(destinoDeConcepto(orden, balatas)).toBe('pendiente-49');
    expect(destinoDeConcepto(orden, comida)).toBe(FUERA_DE_ORDEN);
  });

  it('un concepto que no es de mantenimiento nunca entra a la orden', () => {
    const orden = armar([reparacionDesdePendiente(pendiente)], { asignacion: { 2: 'pendiente-49' } });
    expect(destinoDeConcepto(orden, comida)).toBe(FUERA_DE_ORDEN);
  });

  it('regresa el concepto a la primera reparación si se quitó la que tenía elegida', () => {
    const orden = armar([reparacionDesdePendiente(pendiente)], { asignacion: { 1: 'nueva-borrada' } });
    expect(destinoDeConcepto(orden, balatas)).toBe('pendiente-49');
  });

  it('una reparación resuelta sale de pendientes', () => {
    const [servicio] = serviciosDeOrden(armar([reparacionDesdePendiente(pendiente)]), [balatas, comida], 2300);
    expect(servicio.punto_id).toBe('49');
    expect(servicio.pendiente_sigue).toBeUndefined();
    expect(servicio.gastos).toEqual([{
      id_gasto: 2300,
      conceptos: [{ categoria_label: 'Refacciones', descripcion: 'Balatas', precio_unitario: 100, cantidad: 2 }],
    }]);
  });

  it('una reparación que sigue pendiente no se cierra y lleva lo que falta', () => {
    const reparacion = { ...reparacionDesdePendiente(pendiente), destino: DESTINO_PENDIENTE.SIGUE, falta: ' Falta el lado derecho ' };
    const [servicio] = serviciosDeOrden(armar([reparacion]), [balatas], 2300);
    expect(servicio.punto_id).toBeUndefined();
    expect(servicio.pendiente_sigue).toEqual({ id: '49', descripcion: 'Falta el lado derecho' });
  });

  it('una reparación sin conceptos no lleva gasto', () => {
    const [, segunda] = serviciosDeOrden(armar([reparacionDesdePendiente(pendiente), { ...reparacionNueva(), texto: 'Engrasar' }]), [balatas], 1);
    expect(segunda.gastos).toEqual([]);
  });

  it('suma mano de obra y solo los conceptos incluidos', () => {
    const orden = armar([{ ...reparacionDesdePendiente(pendiente), costo_mano_obra: '30' }]);
    expect(totalDeOrden(orden, [balatas, comida])).toBe(230);
  });

  it('dice qué falta antes de guardar', () => {
    const lista = reparacionDesdePendiente(pendiente);
    expect(faltanteDeOrden(armar([], { unidadId: '' }), [balatas])).toMatch('el camión');
    expect(faltanteDeOrden(armar([]), [balatas])).toMatch('reparación');
    expect(faltanteDeOrden(armar([reparacionNueva()]), [balatas])).toMatch('Describe');
    expect(faltanteDeOrden(armar([{ ...lista, destino: DESTINO_PENDIENTE.SIGUE, falta: '' }]), [balatas])).toMatch('qué falta');
    expect(faltanteDeOrden(armar([lista]), [comida])).toMatch('Al menos un concepto');
    expect(faltanteDeOrden(armar([lista]), [{ ...balatas, cantidad: '0' }])).toMatch('cantidad');
    expect(faltanteDeOrden(armar([lista]), [balatas])).toBeNull();
  });

  it('solo ofrece los pendientes abiertos de la unidad', () => {
    const lista = [pendiente, { ...pendiente, id: '50', truck_id: '8' }, { ...pendiente, id: '51', estatus: 'descartado' }];
    expect(pendientesDeUnidad(lista, { unidadTipo: 'camion', unidadId: 9 }).map((p) => p.id)).toEqual(['49']);
    expect(pendientesDeUnidad(lista, { unidadTipo: 'camion', unidadId: '' })).toEqual([]);
  });

  it('lee los conceptos de un gasto ya guardado y agrupa sus órdenes', () => {
    const gasto = { detalles: [{ id_detalle_gasto: '7', tipo_gasto: 'Mantenimiento', descripcion_articulo: 'Filtro', cantidad_articulo: '1', precio_unitario: '10.50', nombre_categoria: 'Refacciones' }] };
    expect(esGastoDeMantenimiento(gasto)).toBe(true);
    expect(esGastoDeMantenimiento({ detalles: [] })).toBe(false);
    expect(conceptosDeGasto(gasto)[0]).toMatchObject({ id: '7', precio: '10.50', esMantenimiento: true });
    expect(mapaDeOrdenes([{ id_gasto: '5', id_orden: '1' }, { id_gasto: 5, id_orden: 2 }]).get('5')).toEqual([1, 2]);
  });
});
