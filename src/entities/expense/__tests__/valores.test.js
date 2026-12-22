import { describe, it, expect } from 'vitest';
import { montoTotalEnMonedaDelPais, repartirPorTipo, SIN_TIPO } from '../model/valores';

const concepto = (tipo, cantidad, precio) => ({ tipo_gasto: tipo, cantidad_articulo: cantidad, precio_unitario: precio });

describe('montoTotalEnMonedaDelPais', () => {
  it('en US usa monto_total', () => {
    expect(montoTotalEnMonedaDelPais({ pais: 'US', monto_total: '150.50', detalles: [concepto('Diesel', 1, 100)] })).toBe(150.5);
  });
  it('en US sin monto_total cae a la suma de conceptos', () => {
    expect(montoTotalEnMonedaDelPais({ pais: 'US', monto_total: '0', detalles: [concepto('Diesel', 2, 40)] })).toBe(80);
  });
  it('en MX usa la cantidad original en pesos, no el monto_total en USD', () => {
    expect(montoTotalEnMonedaDelPais({ pais: 'MX', monto_total: '50', cantidad_original: '1000', detalles: [concepto('Diesel', 1, 900)] })).toBe(1000);
  });
  it('en MX sin cantidad original suma los conceptos', () => {
    expect(montoTotalEnMonedaDelPais({ pais: 'MX', monto_total: '50', cantidad_original: null, detalles: [concepto('Diesel', 3, 100)] })).toBe(300);
  });
});

describe('repartirPorTipo', () => {
  it('reparte en proporción a los subtotales y suma el monto completo', () => {
    const gasto = { detalles: [concepto('Diesel', 1, 75), concepto('Llantas', 1, 25), concepto('Diesel', 0, 0)] };
    expect(repartirPorTipo(gasto, 200)).toEqual({ Diesel: 150, Llantas: 50 });
  });
  it('si los conceptos están en 0 reparte en partes iguales', () => {
    expect(repartirPorTipo({ detalles: [concepto('A', 0, 0), concepto('B', 0, 0)] }, 100)).toEqual({ A: 50, B: 50 });
  });
  it('conceptos sin tipo y gastos sin conceptos van a "Sin tipo"', () => {
    expect(repartirPorTipo({ detalles: [concepto(null, 1, 10)] }, 40)).toEqual({ [SIN_TIPO]: 40 });
    expect(repartirPorTipo({ detalles: [] }, 40)).toEqual({ [SIN_TIPO]: 40 });
  });
  it('monto 0 no aporta nada', () => {
    expect(repartirPorTipo({ detalles: [concepto('A', 1, 10)] }, 0)).toEqual({});
  });
});
