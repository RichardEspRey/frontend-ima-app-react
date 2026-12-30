import { describe, it, expect } from "vitest"
import {
  mesesMoviles,
  margenPorMes,
  estadoDeDestino,
  datosGoingUp,
  millasPracticasTotales,
  porMilla,
  ordenarViajes,
  siguienteOrden,
  opcionesUnicas,
} from "../model/margen"

describe("mesesMoviles", () => {
  it("son los 12 meses que terminan en el actual, cruzando el año", () => {
    const meses = mesesMoviles(new Date(2026, 10, 5))
    expect(meses).toHaveLength(12)
    expect(meses[0]).toEqual({ anio: 2025, mes: 12 })
    expect(meses[11]).toEqual({ anio: 2026, mes: 11 })
  })
})

describe("margenPorMes", () => {
  const meses = mesesMoviles(new Date(2026, 10, 5))
  const viaje = (creation_date, total_rate, diesel, driver_pay) => ({
    creation_date,
    total_rate,
    diesel,
    driver_pay,
    totalMargin: total_rate - diesel - driver_pay,
  })

  it("reparte por mes de creación y suma el margen", () => {
    const filas = margenPorMes(
      [viaje("2026-10-02 08:00:00", 1000, 300, 200), viaje("2026-10-30 23:59:59", 500, 100, 100)],
      meses
    )
    const octubre = filas.find((f) => f.etiqueta === "Oct 26")
    expect(octubre.viajes).toBe(2)
    expect(octubre.margen).toBe(800)
  })

  it("los porcentajes salen de los totales del mes, no del promedio por viaje", () => {
    const filas = margenPorMes(
      [viaje("2026-10-02", 1000, 300, 200), viaje("2026-10-15", 3000, 300, 600)],
      meses
    )
    const octubre = filas.find((f) => f.etiqueta === "Oct 26")
    expect(octubre.pctDiesel).toBeCloseTo(15)
    expect(octubre.pctDriver).toBeCloseTo(20)
  })

  it("un mes sin tarifa no tiene porcentaje", () => {
    const filas = margenPorMes([], meses)
    expect(filas.every((f) => f.pctDiesel === null && f.pctDriver === null)).toBe(true)
  })

  it("ignora los viajes fuera de la ventana o sin fecha", () => {
    const filas = margenPorMes([viaje("2025-11-30", 1000, 0, 0), viaje("", 1000, 0, 0)], meses)
    expect(filas.reduce((suma, f) => suma + f.viajes, 0)).toBe(0)
  })
})

describe('estadoDeDestino', () => {
  it('toma lo que va después de la última coma y lo normaliza', () => {
    expect(estadoDeDestino('Oklahoma City, OK.')).toBe('OK');
    expect(estadoDeDestino('Nuevo Laredo, Tamps')).toBe('TAMPS');
    expect(estadoDeDestino('Reynosa, TAMPS')).toBe('TAMPS');
    expect(estadoDeDestino('Dallas, Texas')).toBe('TX');
  });

  it('sin coma usa la última palabra si parece abreviatura', () => {
    expect(estadoDeDestino('Portland IN')).toBe('IN');
    expect(estadoDeDestino('Faribault. MN.')).toBe('MN');
    expect(estadoDeDestino('Nuevo Laredo')).toBe('');
    expect(estadoDeDestino('')).toBe('');
    expect(estadoDeDestino(null)).toBe('');
  });
});

describe('datosGoingUp', () => {
  const etapas = [
    { travel_direction: null, stageType: 'emptyMileage', destination: 'Laredo, TX', company_name: null },
    { travel_direction: 'Going Up', destination: 'Atlanta, GA.', company_name: ' INDIANA BROKERS ' },
    { travel_direction: 'Going Down', destination: 'Monterrey, NL', company_name: 'OTRO' },
  ];

  it('saca broker y estado de la etapa Going Up', () => {
    expect(datosGoingUp(etapas)).toEqual({ broker: 'INDIANA BROKERS', estado: 'GA', destino: 'Atlanta, GA.' });
  });

  it('sin Going Up devuelve vacíos', () => {
    expect(datosGoingUp([etapas[0]])).toEqual({ broker: '', estado: '', destino: '' });
    expect(datosGoingUp()).toEqual({ broker: '', estado: '', destino: '' });
  });
});

describe('millasPracticasTotales y porMilla', () => {
  it('suma todas las etapas e ignora vacíos', () => {
    expect(millasPracticasTotales([
      { millas_pcmiller_practicas: '150' },
      { millas_pcmiller_practicas: null },
      { millas_pcmiller_practicas: '1200.5' },
    ])).toBe(1350.5);
  });

  it('divide entre las millas; sin millas no hay valor', () => {
    expect(porMilla(1000, 500)).toBe(2);
    expect(porMilla(1000, 0)).toBeNull();
  });
});

describe('ordenarViajes', () => {
  const viajes = [
    { trip_id: 1, total_rate: 3000, millasPracticas: 1000 },
    { trip_id: 2, total_rate: 1000, millasPracticas: 200 },
    { trip_id: 3, total_rate: 2000, millasPracticas: 0 },
  ];

  it('ordena por monto de mayor a menor y al revés', () => {
    expect(ordenarViajes(viajes, { campo: 'total_rate', dir: 'desc' }, false).map(v => v.trip_id)).toEqual([1, 3, 2]);
    expect(ordenarViajes(viajes, { campo: 'total_rate', dir: 'asc' }, false).map(v => v.trip_id)).toEqual([2, 3, 1]);
  });

  it('con el switch de millas ordena por lo que se ve y deja al final los que no tienen millas', () => {
    expect(ordenarViajes(viajes, { campo: 'total_rate', dir: 'desc' }, true).map(v => v.trip_id)).toEqual([2, 1, 3]);
    expect(ordenarViajes(viajes, { campo: 'total_rate', dir: 'asc' }, true).map(v => v.trip_id)).toEqual([1, 2, 3]);
  });

  it('sin orden deja la lista igual', () => {
    expect(ordenarViajes(viajes, { campo: null }, false)).toBe(viajes);
  });
});

describe('siguienteOrden', () => {
  it('cicla mayor a menor → menor a mayor → sin orden', () => {
    const a = siguienteOrden({ campo: null }, 'diesel');
    expect(a).toEqual({ campo: 'diesel', dir: 'desc' });
    const b = siguienteOrden(a, 'diesel');
    expect(b).toEqual({ campo: 'diesel', dir: 'asc' });
    expect(siguienteOrden(b, 'diesel').campo).toBeNull();
    expect(siguienteOrden(b, 'total_rate')).toEqual({ campo: 'total_rate', dir: 'desc' });
  });
});

describe('opcionesUnicas', () => {
  it('lista sin repetidos ni vacíos, en orden', () => {
    expect(opcionesUnicas([{ e: 'GA' }, { e: '' }, { e: 'OK' }, { e: 'GA' }], 'e')).toEqual(['GA', 'OK']);
  });

  it('ordena las unidades como números', () => {
    expect(opcionesUnicas([{ c: '10' }, { c: '2' }, { c: '' }, { c: '1' }], 'c')).toEqual(['1', '2', '10']);
  });
});
