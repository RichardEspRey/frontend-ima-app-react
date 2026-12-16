import { describe, it, expect } from 'vitest';
import {
  cuentaDadaDeBaja, esAdmin, estaActivo, fechaDeBaja, motivoParaNoDarDeBaja, motivoParaNoReactivar, motivoValido,
  separarPorEstado, sesionDadaDeBaja, textoDeBaja,
} from '../bajaUsuarios';

const richard = { id: '14', type: 'Admin', active: '1' };
const israel = { id: '15', type: 'Admin', active: '1' };
const mia = { id: '19', type: 'Administrativo', active: '1' };
const sesionRichard = { id: '14', tipo_usuario: 'Admin' };

describe('estado de la cuenta', () => {
  it('trata como activa una cuenta sin valor y como baja el 0', () => {
    expect(estaActivo({ active: '1' })).toBe(true);
    expect(estaActivo({ active: null })).toBe(true);
    expect(estaActivo({ active: '0' })).toBe(false);
    expect(estaActivo({ active: 0 })).toBe(false);
  });

  it('reconoce al Admin por type o por tipo_usuario', () => {
    expect(esAdmin(richard)).toBe(true);
    expect(esAdmin(sesionRichard)).toBe(true);
    expect(esAdmin(mia)).toBe(false);
  });

  it('separa activos y bajas', () => {
    const { activos, bajas } = separarPorEstado([richard, { ...mia, active: '0' }]);
    expect(activos).toEqual([richard]);
    expect(bajas.map((u) => u.id)).toEqual(['19']);
  });
});

describe('motivoParaNoDarDeBaja', () => {
  const todos = [richard, israel, mia];

  it('deja a un Admin dar de baja a otra persona', () => {
    expect(motivoParaNoDarDeBaja(sesionRichard, mia, todos)).toBeNull();
    expect(motivoParaNoDarDeBaja(sesionRichard, israel, todos)).toBeNull();
  });

  it('no deja a quien no es Admin', () => {
    expect(motivoParaNoDarDeBaja({ id: '19', tipo_usuario: 'Administrativo' }, israel, todos)).toMatch(/Solo un Admin/);
  });

  it('no deja darse de baja a sí mismo', () => {
    expect(motivoParaNoDarDeBaja(sesionRichard, richard, todos)).toMatch(/ti mismo/);
  });

  it('no deja sin Admin activo', () => {
    const conUnSoloAdmin = [richard, { ...israel, active: '0' }, mia];
    expect(motivoParaNoDarDeBaja({ id: '99', tipo_usuario: 'Admin' }, richard, conUnSoloAdmin)).toMatch(/último Admin/);
  });

  it('avisa si ya estaba dado de baja', () => {
    expect(motivoParaNoDarDeBaja(sesionRichard, { ...mia, active: '0' }, todos)).toMatch(/ya estaba/);
  });
});

describe('motivoParaNoReactivar', () => {
  it('solo un Admin reactiva y solo cuentas dadas de baja', () => {
    expect(motivoParaNoReactivar(sesionRichard, { ...mia, active: '0' })).toBeNull();
    expect(motivoParaNoReactivar(sesionRichard, mia)).toMatch(/ya está activo/);
    expect(motivoParaNoReactivar({ id: '19', tipo_usuario: 'Administrativo' }, { ...mia, active: '0' })).toMatch(/Solo un Admin/);
  });
});

describe('textos', () => {
  it('pide un motivo de al menos tres letras', () => {
    expect(motivoValido('  ok ')).toBe(false);
    expect(motivoValido('Renunció')).toBe(true);
  });

  it('arma la fecha y quién sin correrla de día', () => {
    expect(fechaDeBaja('2026-12-15 23:40:00')).toMatch(/15/);
    expect(fechaDeBaja(null)).toBe('');
    expect(textoDeBaja({ baja_fecha: '2026-12-15 10:00:00', baja_por_nombre: 'Richard' })).toMatch(/^Dado de baja el 15 .*2026 por Richard$/);
    expect(textoDeBaja({ active: '0' })).toBe('Dado de baja');
  });
});

describe('respuestas del servidor', () => {
  it('detecta la cuenta dada de baja al iniciar sesión, con o sin el servidor nuevo', () => {
    expect(cuentaDadaDeBaja({ status: 'error', code: 'cuenta_dada_de_baja' })).toBe(true);
    expect(cuentaDadaDeBaja({ status: 'success', user: { id: '19', active: '0' } })).toBe(true);
    expect(cuentaDadaDeBaja({ status: 'success', user: { id: '19', active: '1' } })).toBe(false);
    expect(cuentaDadaDeBaja({ status: 'error', message: 'Usuario o contraseña incorrectos' })).toBe(false);
  });

  it('solo cierra la sesión cuando el servidor dice active 0', () => {
    expect(sesionDadaDeBaja({ status: 'success', active: 0, features: [] })).toBe(true);
    expect(sesionDadaDeBaja({ status: 'success', active: 1, features: [] })).toBe(false);
    expect(sesionDadaDeBaja({ status: 'success', features: [] })).toBe(false);
    expect(sesionDadaDeBaja({ status: 'error', active: 0 })).toBe(false);
  });
});
