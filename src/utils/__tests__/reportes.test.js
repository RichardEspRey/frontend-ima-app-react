import { describe, it, expect } from 'vitest';
import {
  dieselPorMes, dineroCorto, etiquetaMes, etiquetaPeriodoPrecio, fechaDePeriodo, finanzasPorMes, mantenimientoPorMes,
  mesCerrado, preciosEnRango, ultimosMeses, variacion,
} from '../reportes';

const HOY = new Date(2026, 11, 15);

describe('etiquetaMes', () => {
  it('abrevia el mes en español', () => {
    expect(etiquetaMes('2026-01')).toBe('ene 26');
    expect(etiquetaMes('0000-00')).toBe('0000-00');
  });
});

describe('mantenimientoPorMes', () => {
  it('descarta los periodos sin fecha y ordena', () => {
    const filas = mantenimientoPorMes([
      { periodo: '2026-02', total: 10 },
      { periodo: '0000-00', total: 518.57 },
      { periodo: '2026-01', total: '5.5' },
    ]);
    expect(filas.map((f) => f.periodo)).toEqual(['2026-01', '2026-02']);
    expect(filas[0].total).toBe(5.5);
  });
});

describe('finanzasPorMes', () => {
  it('parte lo facturado en cobrado y por cobrar', () => {
    const [mes] = finanzasPorMes([{ periodo: '2026-11', total_rate: '195309.32', total_paid: '50806.65' }]);
    expect(mes.facturado).toBeCloseTo(195309.32);
    expect(mes.cobrado + mes.porCobrar).toBeCloseTo(mes.facturado);
  });
  it('si se cobró de más, no hay por cobrar negativo', () => {
    const [mes] = finanzasPorMes([{ periodo: '2026-01', total_rate: '100', total_paid: '120' }]);
    expect(mes.porCobrar).toBe(0);
    expect(mes.cobrado).toBe(100);
  });
});

describe('ultimosMeses', () => {
  it('deja los últimos N meses contando el actual', () => {
    const filas = ['2025-06', '2025-07', '2026-07', '2026-12'].map((periodo) => ({ periodo }));
    expect(ultimosMeses(filas, 6, HOY).map((f) => f.periodo)).toEqual(['2026-07', '2026-12']);
    expect(ultimosMeses(filas, 12, HOY).map((f) => f.periodo)).toEqual(['2026-07', '2026-12']);
  });
});

describe('dieselPorMes', () => {
  it('arma el periodo con año y mes y ordena de viejo a nuevo', () => {
    const filas = dieselPorMes([
      { anio: '2026', mes: '12', total_galones: '7604.38', total_monto: '36827.73', total_fleetone: '2556.95', avg_cost: '4.71' },
      { anio: '2026', mes: '1', total_galones: '11613.62', total_monto: '36631.01', total_fleetone: '33407.45', avg_cost: '2.88' },
    ]);
    expect(filas.map((f) => f.periodo)).toEqual(['2026-01', '2026-12']);
    expect(filas[1].precio).toBe(4.71);
  });
});

describe('fechaDePeriodo y precios', () => {
  it('entiende día, semana ISO y mes', () => {
    expect(fechaDePeriodo('2026-01-03')).toEqual(new Date(2026, 0, 3));
    expect(fechaDePeriodo('2026-W01')).toEqual(new Date(2025, 11, 29));
    expect(fechaDePeriodo('2026-12')).toEqual(new Date(2026, 11, 1));
    expect(fechaDePeriodo('basura')).toBeNull();
  });
  it('filtra por rango y quita precios en cero', () => {
    const filas = preciosEnRango(
      [{ id: '2026-05', y: 3 }, { id: '2026-08', y: 4 }, { id: '2026-09', y: 0 }],
      6, 'month', HOY,
    );
    expect(filas.map((f) => f.id)).toEqual(['2026-08']);
  });
  it('etiqueta cada periodo', () => {
    expect(etiquetaPeriodoPrecio('2026-W07', 'week')).toBe('Sem 7');
    expect(etiquetaPeriodoPrecio('2026-12-09', 'day')).toBe('9 dic');
  });
});

describe('mesCerrado y variacion', () => {
  it('toma el último mes que ya terminó', () => {
    const filas = ['2026-10', '2026-11', '2026-12'].map((periodo) => ({ periodo }));
    expect(mesCerrado(filas, HOY)).toEqual({ ultimo: { periodo: '2026-11' }, anterior: { periodo: '2026-10' } });
  });
  it('calcula la variación y no divide entre cero', () => {
    expect(variacion(110, 100)).toBeCloseTo(0.1);
    expect(variacion(5, 0)).toBeNull();
  });
});

describe('dineroCorto', () => {
  it('abrevia miles y millones', () => {
    expect(dineroCorto(195309)).toBe('$195k');
    expect(dineroCorto(1500000)).toBe('$1.5M');
    expect(dineroCorto(88)).toBe('$88');
  });
});
