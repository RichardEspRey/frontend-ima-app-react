import { describe, expect, it } from 'vitest';
import { conOrigenes, ordenTieneOrigen, ordenTieneReparacion, reparacionesDeOrdenes, detallesDeGastos, gastoIncompleto, totalDeGastos
} from '../ordenesServicio';

const ordenes = [
  { servicios: [{ tipo_reparacion: 'Ajuste de frenos generales' }, { tipo_reparacion: 'Lavado de unidad' }] },
  { servicios: [{ tipo_reparacion: ' lavado de unidad ' }, { tipo_reparacion: 'Cambio de balatas y frenos' }, { tipo_reparacion: null }] },
  { servicios: [] },
  {},
];

describe('reparacionesDeOrdenes', () => {
  it('junta las reparaciones de todas las órdenes sin repetir ni vacías, en orden alfabético', () => {
    expect(reparacionesDeOrdenes(ordenes)).toEqual([
      'Ajuste de frenos generales',
      'Cambio de balatas y frenos',
      'Lavado de unidad',
    ]);
  });

  it('aguanta una lista vacía o ausente', () => {
    expect(reparacionesDeOrdenes(undefined)).toEqual([]);
  });
});

describe('ordenTieneReparacion', () => {
  it('encuentra la palabra en cualquier parte, sin importar mayúsculas ni acentos', () => {
    expect(ordenTieneReparacion(ordenes[0], 'FRENOS')).toBe(true);
    expect(ordenTieneReparacion(ordenes[1], 'balatas')).toBe(true);
    expect(ordenTieneReparacion({ servicios: [{ tipo_reparacion: 'Reparación de suspensión' }] }, 'reparacion de suspension')).toBe(true);
  });

  it('deja fuera las órdenes que no la tienen', () => {
    expect(ordenTieneReparacion(ordenes[0], 'balatas')).toBe(false);
    expect(ordenTieneReparacion(ordenes[3], 'frenos')).toBe(false);
  });

  it('sin texto deja pasar todas', () => {
    expect(ordenTieneReparacion(ordenes[3], '  ')).toBe(true);
  });
});

describe('conOrigenes', () => {
  it('le pone a cada servicio su origen por id y deja vacío el que no tiene', () => {
    const origenes = new Map([['10', 'Externo']]);
    const [orden] = conOrigenes([{ id_orden: '1', servicios: [{ id_servicio: '10' }, { id_servicio: '11' }] }], origenes);
    expect(orden.servicios.map((s) => s.origen_servicio)).toEqual(['Externo', null]);
  });

  it('respeta el origen si la orden ya lo trae', () => {
    const [orden] = conOrigenes([{ servicios: [{ id_servicio: '10', origen_servicio: 'Interno' }] }], new Map([['10', 'Externo']]));
    expect(orden.servicios[0].origen_servicio).toBe('Interno');
  });
});

describe('ordenTieneOrigen', () => {
  const orden = { servicios: [{ origen_servicio: 'Interno' }, { origen_servicio: 'externo' }] };

  it('encuentra la orden si alguno de sus servicios tiene ese origen', () => {
    expect(ordenTieneOrigen(orden, 'Externo')).toBe(true);
    expect(ordenTieneOrigen({ servicios: [{ origen_servicio: null }] }, 'Interno')).toBe(false);
  });

  it('sin origen elegido deja pasar todas', () => {
    expect(ordenTieneOrigen({}, '')).toBe(true);
  });
});

import { recortarPorReparacion } from '../ordenesServicio';

describe('recortarPorReparacion', () => {
  const orden = {
    id_orden: '389',
    servicios: [
      { id_servicio: '1', tipo_reparacion: 'Cambiar 2 llantas' },
      { id_servicio: '2', tipo_reparacion: 'Cambiar filtro diesel' },
      { id_servicio: '3', tipo_reparacion: 'Revisar LLANTAS traseras' },
      { id_servicio: '4', tipo_reparacion: 'Patín izquierdo más bajo' },
    ],
  };

  it('deja solo los servicios que mencionan la palabra y recuerda cuántos tenía', () => {
    const recortada = recortarPorReparacion(orden, 'llanta');
    expect(recortada.servicios.map((s) => s.id_servicio)).toEqual(['1', '3']);
    expect(recortada.servicios_totales).toBe(4);
    expect(recortada.id_orden).toBe('389');
  });

  it('ignora acentos y mayúsculas', () => {
    expect(recortarPorReparacion(orden, 'patin').servicios).toHaveLength(1);
  });

  it('devuelve null si ningún servicio coincide', () => {
    expect(recortarPorReparacion(orden, 'frenos')).toBeNull();
  });

  it('sin búsqueda deja la orden igual', () => {
    expect(recortarPorReparacion(orden, '  ')).toBe(orden);
  });
});

describe('gastos agregados a una orden', () => {
  const gasto = {
    pais: 'US',
    id_gasto: '900',
    conceptos: [{ categoria: '4', descripcion: ' Balatas ', precio_unitario: '50.5', cantidad: '2' }],
  };

  it('suma los conceptos', () => {
    expect(totalDeGastos([gasto, gasto])).toBe(202);
    expect(totalDeGastos(undefined)).toBe(0);
  });

  it('pide país, categoría, descripción y cantidad', () => {
    expect(gastoIncompleto(gasto)).toBe(false);
    expect(gastoIncompleto({ ...gasto, pais: '' })).toBe(true);
    expect(gastoIncompleto({ ...gasto, conceptos: [] })).toBe(true);
    for (const cambio of [{ categoria: '' }, { descripcion: '  ' }, { cantidad: 0 }]) {
      expect(gastoIncompleto({ ...gasto, conceptos: [{ ...gasto.conceptos[0], ...cambio }] })).toBe(true);
    }
  });

  it('cada concepto conserva su gasto y no toca el inventario', () => {
    expect(detallesDeGastos([gasto], [{ value: 4, label: 'Refacciones' }])).toEqual([{
      id_articulo: null, tipo_detalle: 'Gasto', descripcion: 'Balatas', cantidad: 2, costo: 50.5, categoria: 'Refacciones', id_gasto: '900',
    }]);
  });
});
