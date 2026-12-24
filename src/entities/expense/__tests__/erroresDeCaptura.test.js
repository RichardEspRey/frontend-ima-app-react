import { describe, expect, it } from 'vitest';
import { erroresDeCaptura, erroresDeEdicion } from '../model/erroresDeCaptura';

const hoy = new Date(2026, 11, 24);
const renglon = { id: 1, expenseType: '1', category: null, subcategory: null, price: '10', quantity: '1' };
const gasto = { pais: 'US', fechaTicket: hoy, fechaContable: hoy, montoOriginal: '', tipoCambio: '', renglones: [renglon] };
const revisar = (cambios) => erroresDeCaptura({ ...gasto, ...cambios }, hoy);

describe('errores al capturar un gasto', () => {
  it('no marca nada cuando está completo', () => expect(revisar({}).total).toBe(0));

  it('marca a la vez todo lo que falta', () => {
    const { campos, total } = revisar({ pais: undefined, fechaTicket: null, renglones: [] });
    expect(total).toBe(3);
    expect(campos).toMatchObject({ pais: expect.any(String), fechaTicket: expect.any(String), conceptos: expect.any(String) });
  });

  it('pide el tipo de cambio solo con un monto en pesos', () => {
    expect(revisar({ pais: 'MX', montoOriginal: '500' }).campos.tipoCambio).toBeTruthy();
    expect(revisar({ pais: 'MX', montoOriginal: '500', tipoCambio: '17.5' }).total).toBe(0);
    expect(revisar({ pais: 'MX' }).total).toBe(0);
    expect(revisar({ montoOriginal: '500', tipoCambio: 'abc' }).total).toBe(0);
  });

  it('señala el renglón y el campo que están mal', () => {
    const { renglones, total } = revisar({ renglones: [renglon, { ...renglon, id: 2, expenseType: '3', category: '1', price: '1250,50' }] });
    expect(renglones[1].precio).toBeNull();
    expect(renglones[2].precio).toMatch(/coma/);
    expect(renglones[2].subcategoria).toBeTruthy();
    expect(total).toBe(2);
  });
});

describe('erroresDeEdicion', () => {
  const gasto = { pais: 'US', fecha: new Date(2026, 11, 20), montoOriginal: '', tipoCambio: '', total: '50.00', renglones: [{ id: 7, price: '50', quantity: '1' }] };
  const hoy = new Date(2026, 11, 24);

  it('acepta un gasto en dólares sin monto original', () => {
    expect(erroresDeEdicion(gasto, hoy).total).toBe(0);
  });

  it('en pesos siempre pide el tipo de cambio', () => {
    expect(erroresDeEdicion({ ...gasto, pais: 'MX' }, hoy).campos.tipoCambio).toBe('Escribe el tipo de cambio.');
  });

  it('marca la fecha vacía, el total y el concepto ilegibles', () => {
    const { campos, renglones, total } = erroresDeEdicion({ ...gasto, fecha: null, total: '12abc', renglones: [{ id: 7, price: '1250,50', quantity: '1' }] }, hoy);
    expect(total).toBe(3);
    expect(campos.fecha).toBeTruthy();
    expect(renglones[7].precio).toContain('punto');
  });
});
