import { describe, expect, it } from 'vitest';
import { problemaDeFechas } from '../fechas';

describe('problemaDeFechas', () => {
  const hoy = new Date(2026, 11, 23);
  const revisar = (fecha) => problemaDeFechas([{ etiqueta: 'fecha contable', fecha }], hoy);

  it('deja pasar fechas normales, como texto o como Date', () => {
    expect(revisar('2026-12-05')).toBeNull();
    expect(revisar(new Date(2025, 0, 31))).toBeNull();
    expect(revisar('2027-01-02')).toBeNull();
  });

  it('pide la fecha cuando está vacía', () => {
    for (const vacia of ['', null, undefined, '0000-00-00', new Date('nada')]) {
      expect(revisar(vacia)).toEqual({ titulo: 'Falta la fecha', texto: 'Selecciona la fecha contable.' });
    }
  });

  it('detiene el año escrito con dos cifras o fuera de rango', () => {
    const anio26 = new Date(2026, 11, 5);
    anio26.setFullYear(26);
    for (const mala of ['0026-12-05', anio26, '1926-12-05', '2206-12-05', '2026-02-31']) {
      expect(revisar(mala)?.titulo).toBe('Revisa la fecha');
    }
  });

  it('avisa de la primera que esté mal', () => {
    expect(problemaDeFechas([{ etiqueta: 'fecha del ticket', fecha: '2026-12-05' }, { etiqueta: 'fecha contable', fecha: '' }], hoy).texto)
      .toBe('Selecciona la fecha contable.');
  });
});
