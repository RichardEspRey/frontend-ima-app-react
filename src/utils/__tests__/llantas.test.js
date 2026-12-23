import { describe, expect, it } from 'vitest';
import { unidadesDeEjemplo } from '../../services/llantasEjemplo';
import { cambioMasAntiguo, conCambio, diasDeUso, estadoLlanta, estadoUnidad, filasDeLlantas, formatoFecha, formatoMillas, posicionesDe } from '../llantas';

const caja = (llantas) => ({ id: 'c', tipo: 'caja', unidad: 'C-1', llantas });
const todas = (millas, fecha = '2026-10-01') => Object.fromEntries(posicionesDe('caja').map((p) => [p, { fecha, millas }]));

describe('llantas', () => {
  it('un camión lleva 10 llantas y una caja 8, sin repetir posición', () => {
    expect(posicionesDe('camion')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(posicionesDe('caja')).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(posicionesDe('otro')).toEqual([]);
  });

  it('el aviso empieza justo en el límite', () => {
    expect([59999, 60000, 89999, '90000'].map((millas) => estadoLlanta({ millas }))).toEqual(['ok', 'alerta', 'alerta', 'critico']);
    expect(estadoLlanta(undefined)).toBe('sin-dato');
    expect(estadoLlanta({ millas: null })).toBe('sin-dato');
  });

  it('la unidad toma el estado de su peor llanta, aunque no sea la más antigua', () => {
    const unidad = caja({ ...todas(1000, '2026-01-01'), 3: { fecha: '2026-09-01', millas: 95000 } });
    expect(cambioMasAntiguo(unidad).posicion).toBe(1);
    expect(estadoUnidad(unidad)).toEqual({ estado: 'critico', cantidad: 1 });
  });

  it('una unidad sin registros no rompe la tabla', () => {
    const [fila] = filasDeLlantas([caja(undefined)]);
    expect(fila).toMatchObject({ antiguo: null, estado: 'sin-dato', cantidad: 8 });
    expect([formatoFecha(undefined), formatoMillas(null), diasDeUso(null)]).toEqual(['—', '—', null]);
  });

  it('los días se cuentan por fecha y no por hora', () => {
    expect(diasDeUso('2026-12-22', new Date(2026, 11, 23, 0, 5))).toBe(1);
    expect(diasDeUso('2026-12-23', new Date(2026, 11, 23, 23, 59))).toBe(0);
  });

  it('registrar un cambio reinicia solo las posiciones elegidas y no altera la original', () => {
    const antes = caja(todas(95000));
    const despues = conCambio(antes, [2, 5], '2026-12-23');
    expect(despues.llantas[2]).toEqual({ fecha: '2026-12-23', millas: 0 });
    expect(despues.llantas[1].millas).toBe(95000);
    expect(antes.llantas[2].millas).toBe(95000);
  });

  it('los ejemplos no cambian entre recargas', () => {
    expect(unidadesDeEjemplo()).toEqual(unidadesDeEjemplo());
  });
});
