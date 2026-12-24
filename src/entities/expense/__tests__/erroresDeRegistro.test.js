import { describe, expect, it } from 'vitest';
import { erroresDeRegistro } from '../model/erroresDeRegistro';
import { TIPO_REGISTRO, descriptorDe } from '../model/tipos';

const editables = (tipo) => descriptorDe(tipo).campos.filter((campo) => !campo.soloLectura);
const REGLAS_DIESEL = editables(TIPO_REGISTRO.DIESEL);
const REGLAS_GASTO_DE_VIAJE = editables(TIPO_REGISTRO.GASTO);

const carga = { odometro: '152340', galones: '100.5', monto: '412.30', fleetone: '' };

describe('erroresDeRegistro', () => {
  it('deja pasar una carga completa, con Fleet One vacío', () => {
    expect(erroresDeRegistro(REGLAS_DIESEL, carga).total).toBe(0);
  });

  it('marca cada dato obligatorio que falta', () => {
    const { campos, total } = erroresDeRegistro(REGLAS_DIESEL, { odometro: '', galones: null, monto: ' ' });
    expect(total).toBe(3);
    expect(campos.galones).toBe('Este dato es obligatorio.');
  });

  it('distingue un número mal escrito de un cero', () => {
    const { campos } = erroresDeRegistro(REGLAS_DIESEL, { ...carga, galones: '100,5', monto: '0', fleetone: 'abc' });
    expect(campos.galones).toContain('punto');
    expect(campos.monto).toContain('mayor a 0');
    expect(campos.fleetone).toContain('solo números');
  });

  it('el alta manual sigue aceptando cero', () => {
    expect(erroresDeRegistro(REGLAS_DIESEL, { ...carga, odometro: '0' }, { permiteCero: true }).total).toBe(0);
  });

  it('un gasto de viaje pide tipo y monto', () => {
    expect(erroresDeRegistro(REGLAS_GASTO_DE_VIAJE, { tipo_gasto: '', monto: '20' }).campos.tipo_gasto).toBeTruthy();
  });
});
