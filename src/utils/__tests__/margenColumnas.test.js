import { describe, it, expect } from 'vitest';
import {
  estadoDeDestino, datosGoingUp, millasPracticasTotales, porMilla,
  ordenarViajes, siguienteOrden, opcionesUnicas,
} from '../margenColumnas';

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
