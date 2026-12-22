import { describe, it, expect } from 'vitest';
import { recortarViaje, totalesDeVentas, finalizacionDeViaje, fechaCorta, pideFechaDePago, fechaDePagoValida, fechaPagoFinalLocal, tieneEstatus, diasEntre } from '../model/ventas';
import { buildPayloadItem } from '../../../utils/financeHelpers';

const viaje = {
  trip_id: 612,
  trip_number: '267-US-26',
  stages_count: 3,
  total_tarifa: 6100,
  total_pagada: 1500,
  status_trip: 0,
  stages: [
    { trip_stage_id: 1, company_name: 'PALOS GARZA HUB', invoice_number: 'INV-10', rate_tarifa: 3600, paid_rate: '1500' },
    { trip_stage_id: 2, company_name: 'TRIANGLE EAST', invoice_number: 'INV-11', rate_tarifa: 2000, paid_rate: '' },
    { trip_stage_id: 3, company_name: 'Palos Garza Hub', invoice_number: '', rate_tarifa: 500, paid_rate: '0' },
  ],
};

describe('recortarViaje', () => {
  it('sin filtro de compañía ni invoice deja el viaje como está', () => {
    expect(recortarViaje(viaje, {})).toBe(viaje);
    expect(recortarViaje(viaje, { compania: '  ' })).toBe(viaje);
  });

  it('con compañía deja solo sus etapas y recalcula los totales', () => {
    const recortado = recortarViaje(viaje, { compania: 'palos garza' });
    expect(recortado.stages.map((e) => e.trip_stage_id)).toEqual([1, 3]);
    expect(recortado).toMatchObject({ stages_count: 2, etapas_totales: 3, total_tarifa: 4100, total_pagada: 1500 });
    expect(recortado.trip_number).toBe('267-US-26');
  });

  it('un viaje sin etapas de esa compañía no sale', () => {
    expect(recortarViaje(viaje, { compania: 'otra' })).toBeNull();
  });

  it('compañía e invoice juntos tienen que coincidir en la misma etapa', () => {
    expect(recortarViaje(viaje, { compania: 'palos', invoice: 'inv-10' }).stages).toHaveLength(1);
    expect(recortarViaje(viaje, { compania: 'triangle', invoice: 'inv-10' })).toBeNull();
  });

  it('no modifica el viaje original', () => {
    recortarViaje(viaje, { compania: 'triangle' });
    expect(viaje.stages).toHaveLength(3);
    expect(viaje.total_tarifa).toBe(6100);
  });
});

describe('totalesDeVentas', () => {
  it('suma lo que queda a la vista, no los viajes completos', () => {
    const otro = { ...viaje, trip_id: 613, stages: [viaje.stages[1]], total_tarifa: 2000, total_pagada: 0 };
    const visibles = [recortarViaje(viaje, { compania: 'palos' }), recortarViaje(otro, { compania: 'triangle' })].filter(Boolean);
    expect(totalesDeVentas([visibles[0]])).toEqual({ viajes: 1, etapas: 2, tarifa: 4100, pagada: 1500 });
    expect(totalesDeVentas([])).toEqual({ viajes: 0, etapas: 0, tarifa: 0, pagada: 0 });
  });
});

describe('fecha de finalización', () => {
  const conFechas = {
    ...viaje,
    stages: [
      { ...viaje.stages[0], fecha_inicio_cobro: '2026-10-30 09:35:29' },
      { ...viaje.stages[1], fecha_inicio_cobro: '2026-11-05 16:00:00' },
      { ...viaje.stages[2], fecha_inicio_cobro: null },
    ],
  };

  it('la del viaje es la más reciente de sus etapas', () => {
    expect(finalizacionDeViaje(conFechas)).toBe('2026-11-05');
    expect(finalizacionDeViaje(viaje)).toBe('');
    expect(fechaCorta('2026-11-05')).toBe('05/11/2026');
    expect(fechaCorta('')).toBe('');
  });

  it('el rango deja solo las etapas finalizadas entre esas fechas, con los dos extremos', () => {
    const recortado = recortarViaje(conFechas, { desde: '2026-10-30', hasta: '2026-10-31' });
    expect(recortado.stages.map((e) => e.trip_stage_id)).toEqual([1]);
    expect(recortado).toMatchObject({ stages_count: 1, etapas_totales: 3, total_tarifa: 3600 });
    expect(finalizacionDeViaje(recortado)).toBe('2026-10-30');
  });

  it('sirve con un solo extremo', () => {
    expect(recortarViaje(conFechas, { desde: '2026-11-01' }).stages.map((e) => e.trip_stage_id)).toEqual([2]);
    expect(recortarViaje(conFechas, { hasta: '2026-11-01' }).stages.map((e) => e.trip_stage_id)).toEqual([1]);
  });

  it('una etapa sin fecha no entra en ningún rango', () => {
    expect(recortarViaje(viaje, { desde: '2020-01-01' })).toBeNull();
  });

  it('se combina con la compañía', () => {
    expect(recortarViaje(conFechas, { compania: 'palos', desde: '2026-11-01' })).toBeNull();
    expect(recortarViaje(conFechas, { compania: 'triangle', desde: '2026-11-01' }).stages).toHaveLength(1);
  });
});

const naranja = { trip_stage_id: 9, status: 1, status_original: 1, fecha_inicio_cobro: '2026-11-03 14:19:15', payment_method: 'ACH', paid_rate: '1500' };

describe('pideFechaDePago', () => {
  it('solo de naranja a verde', () => {
    expect(pideFechaDePago(naranja, 3)).toBe(true);
    expect(pideFechaDePago(naranja, 2)).toBe(false);
    expect(pideFechaDePago({ ...naranja, status_original: 0 }, 3)).toBe(false);
    expect(pideFechaDePago({ ...naranja, status_original: 2 }, 3)).toBe(false);
    expect(pideFechaDePago({ ...naranja, status_original: 3 }, 3)).toBe(false);
  });

  it('cuenta el status con que llegó del servidor', () => {
    expect(pideFechaDePago({ ...naranja, status: 2 }, 3)).toBe(true);
  });
});

describe('fechaDePagoValida', () => {
  const hoy = '2026-11-28';
  it('acepta del día del cobro a hoy', () => {
    expect(fechaDePagoValida('2026-11-03', naranja, hoy)).toBeNull();
    expect(fechaDePagoValida('2026-11-28', naranja, hoy)).toBeNull();
  });
  it('rechaza vacía, futura o anterior al cobro', () => {
    expect(fechaDePagoValida('', naranja, hoy)).toMatch(/Selecciona/);
    expect(fechaDePagoValida('2026-11-29', naranja, hoy)).toMatch(/futura/);
    expect(fechaDePagoValida('2026-11-02', naranja, hoy)).toMatch(/anterior/);
  });
});

describe('fechaPagoFinalLocal', () => {
  it('usa la hora del cobro para que los días salgan exactos', () => {
    expect(fechaPagoFinalLocal('2026-11-20', naranja)).toBe('2026-11-20 14:19:15');
    expect(fechaPagoFinalLocal('2026-11-20', {})).toBe('2026-11-20 12:00:00');
  });
});

describe('buildPayloadItem con fecha de pago', () => {
  it('manda fecha_pago solo si la etapa queda pagada', () => {
    expect(buildPayloadItem({ ...naranja, status: 3, fecha_pago: '2026-11-20' }).fecha_pago).toBe('2026-11-20');
    expect(buildPayloadItem({ ...naranja, status: 2, fecha_pago: '2026-11-20' })).not.toHaveProperty('fecha_pago');
    expect(buildPayloadItem({ ...naranja, status: 3 })).not.toHaveProperty('fecha_pago');
  });
});

describe('tieneEstatus', () => {
  const conEtapas = { stages: [{ status: 0 }, { status: 1 }, { status: null }] };
  it('encuentra el viaje si alguna etapa tiene el estatus', () => {
    expect(tieneEstatus(conEtapas, 1)).toBe(true);
    expect(tieneEstatus(conEtapas, '1')).toBe(true);
    expect(tieneEstatus(conEtapas, 3)).toBe(false);
    expect(tieneEstatus({ stages: [{ status: null }] }, 0)).toBe(true);
    expect(tieneEstatus(conEtapas, 'All')).toBe(true);
  });
});

describe('diasEntre', () => {
  it('cuenta días de calendario, sin importar la hora', () => {
    expect(diasEntre('2026-11-03 14:19:15', '2026-11-20')).toBe(17);
    expect(diasEntre('2026-11-03', '2026-11-03')).toBe(0);
    expect(diasEntre('', '2026-11-28')).toBeNull();
  });
});
