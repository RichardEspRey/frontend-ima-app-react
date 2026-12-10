import { describe, it, expect } from 'vitest';
import { permisosMovilesPara } from '../usuarios';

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
