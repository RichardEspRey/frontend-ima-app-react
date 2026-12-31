import { describe, expect, it } from 'vitest';
import { formatearNumero, leerNumero, problemaDeNumero, valorNumerico } from '../numeros';

describe('números como los escribe la gente', () => {
  it.each([
    ['$1,250.50', '1250.50'], [' 1 250 ', '1250'], ['1250.5', '1250.5'], ['1,234,567.89 MXN', '1234567.89'],
    ['.5', '0.5'], ['-.5', '-0.5'], ['5.', '5'], ['-300', '-300'], [17.4321, '17.4321'], ['', ''], [null, ''],
  ])('%s se lee como %s', (texto, leido) => expect(leerNumero(texto)).toBe(leido));

  it.each(['1250,50', '1,25', '12abc', '1.2.3', '-', '1e5'])('%s no se adivina', (texto) => {
    expect(leerNumero(texto)).toBeNull();
    expect(problemaDeNumero(texto)).toBeTruthy();
    expect(valorNumerico(texto)).toBe(0);
  });

  it('ordena sin redondear', () => {
    expect(formatearNumero('1250.5', 2)).toBe('1,250.50');
    expect(formatearNumero('17.4321')).toBe('17.4321');
    expect(formatearNumero('-1234567', 2)).toBe('-1,234,567.00');
    expect(formatearNumero('')).toBe('');
    expect(formatearNumero('12abc', 2)).toBe('12abc');
  });
});
