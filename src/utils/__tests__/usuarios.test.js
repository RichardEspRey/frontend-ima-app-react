import { describe, it, expect } from 'vitest';
import { arbolMovil, grupoMovil, permisosMovilesPara } from '../usuarios';

const moviles = [
  { feature_id: '1', feature_key: 'nuevo_gasto' },
  { feature_id: '2', feature_key: 'tracking' },
  { feature_id: '6', feature_key: 'mis_viajes' },
  { feature_id: '7', feature_key: 'mis_pagos' },
  { feature_id: '48', feature_key: 'mobile_viajes_admin' },
];

describe('permisosMovilesPara', () => {
  it('a un Driver solo le deja Mis viajes y Mis pagos', () => {
    expect(permisosMovilesPara(moviles, 'Driver').map((f) => f.feature_key)).toEqual(['mis_viajes', 'mis_pagos']);
    expect(permisosMovilesPara(moviles, ' driver ').map((f) => f.feature_key)).toEqual(['mis_viajes', 'mis_pagos']);
  });
  it('a los demás tipos les quita Mis viajes y Mis pagos', () => {
    const resto = ['nuevo_gasto', 'tracking', 'mobile_viajes_admin'];
    expect(permisosMovilesPara(moviles, 'Administrativo').map((f) => f.feature_key)).toEqual(resto);
    expect(permisosMovilesPara(moviles, 'Admin').map((f) => f.feature_key)).toEqual(resto);
  });
  it('sin lista devuelve vacío', () => {
    expect(permisosMovilesPara(undefined, 'Driver')).toEqual([]);
  });
});

describe('arbolMovil', () => {
  const features = [
    { feature_key: 'mobile_viajes_admin', name: 'Administrador de viajes', module: 'Administrador de Viajes', description: 'Maestro' },
    { feature_key: 'mobile_viajes_crear', name: 'Crear viaje', module: 'Administrador de Viajes' },
    { feature_key: 'mobile_viajes_tab_despacho', name: 'Ver Despacho', module: 'Administrador de Viajes' },
    { feature_key: 'nuevo_gasto', name: 'Nuevo gasto', module: 'Gastos' },
    { feature_key: 'cotizador', name: 'Cotizador', module: 'Viajes' },
    { feature_key: 'otro', name: 'Otro', module: 'Viajes' },
  ];

  it('cuelga del interruptor maestro los demás permisos de su módulo', () => {
    const [viajes] = arbolMovil(features);
    expect(viajes.featureKey).toBe('mobile_viajes_admin');
    expect(viajes.subItems.map((s) => s.featureKey)).toEqual(['mobile_viajes_crear', 'mobile_viajes_tab_despacho']);
  });
  it('un módulo con un solo permiso queda como fila suelta', () => {
    expect(arbolMovil(features)[1]).toEqual({ name: 'Nuevo gasto', featureKey: 'nuevo_gasto', description: 'nuevo_gasto' });
  });
  it('un módulo con varios permisos y sin maestro queda como grupo', () => {
    const grupo = arbolMovil(features)[2];
    expect(grupo.isGroupLabel).toBe(true);
    expect(grupo.name).toBe('Viajes');
    expect(grupo.subItems).toHaveLength(2);
  });
  it('sin lista devuelve vacío', () => {
    expect(arbolMovil(undefined)).toEqual([]);
  });
  it('separa pestañas y permisos avanzados dentro del administrador de viajes, como en Desktop', () => {
    const modulo = 'Administrador de Viajes';
    const [viajes] = arbolMovil([
      { feature_key: 'mobile_viajes_admin', name: 'Administrador de viajes', module: modulo },
      { feature_key: 'mobile_viajes_crear', name: 'Crear viaje', module: modulo },
      { feature_key: 'mobile_viajes_invoice_fields', name: 'Gestionar invoices', module: modulo },
      { feature_key: 'mobile_viajes_tab_despacho', name: 'Ver Despacho', module: modulo },
      { feature_key: 'mobile_view_all_trips', name: 'Visibilidad global de viajes', module: modulo },
      { feature_key: 'mobile_viajes_tab_en_ruta', name: 'Ver En Ruta', module: modulo },
    ]);
    expect(viajes.subItems.map((s) => [s.featureKey, s.group])).toEqual([
      ['mobile_viajes_crear', undefined],
      ['mobile_viajes_tab_despacho', 'Pestañas del Administrador de Viajes'],
      ['mobile_viajes_tab_en_ruta', 'Pestañas del Administrador de Viajes'],
      ['mobile_viajes_invoice_fields', 'Permisos Avanzados'],
      ['mobile_view_all_trips', 'Permisos Avanzados'],
    ]);
  });
});

describe('grupoMovil', () => {
  it('ubica invoices y visibilidad global en Permisos Avanzados', () => {
    expect(grupoMovil('mobile_viajes_invoice_fields')).toBe('Permisos Avanzados');
    expect(grupoMovil('mobile_view_all_trips')).toBe('Permisos Avanzados');
  });
  it('las pestañas van juntas y lo demás queda suelto', () => {
    expect(grupoMovil('mobile_viajes_tab_upcoming')).toBe('Pestañas del Administrador de Viajes');
    expect(grupoMovil('mobile_viajes_crear')).toBeNull();
  });
});
