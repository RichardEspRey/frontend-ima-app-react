import { describe, it, expect } from 'vitest';
import { pideFechaDePago, hoyLocal, fechaDePagoValida, fechaPagoFinalLocal } from '../ventas';
import { buildPayloadItem } from '../financeHelpers';

const naranja = { trip_stage_id: 9, status: 1, status_original: 1, fecha_inicio_cobro: '2026-11-03 14:19:15', payment_method: 'ACH', paid_rate: '1500' };

describe('pideFechaDePago', () => {
  it('solo de naranja a verde', () => {
    expect(pideFechaDePago(naranja, 3)).toBe(true);
    expect(pideFechaDePago(naranja, 2)).toBe(false);
    expect(pideFechaDePago({ ...naranja, status_original: 0 }, 3)).toBe(false);
    expect(pideFechaDePago({ ...naranja, status_original: 2 }, 3)).toBe(false);
    expect(pideFechaDePago({ ...naranja, status_original: 3 }, 3)).toBe(false);
  });

  it('cuenta el status con que llegó del servidor, no el que se cambió en pantalla', () => {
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
    expect(fechaDePagoValida('', naranja, hoy)).toMatch(/Elige/);
    expect(fechaDePagoValida('2026-11-29', naranja, hoy)).toMatch(/futura/);
    expect(fechaDePagoValida('2026-11-02', naranja, hoy)).toMatch(/anterior/);
  });
  it('sin fecha de cobro solo limita el futuro', () => {
    expect(fechaDePagoValida('2020-01-01', { ...naranja, fecha_inicio_cobro: null }, hoy)).toBeNull();
  });
});

describe('fechaPagoFinalLocal', () => {
  it('usa la hora del cobro para que los días salgan exactos', () => {
    expect(fechaPagoFinalLocal('2026-11-20', naranja)).toBe('2026-11-20 14:19:15');
    expect(fechaPagoFinalLocal('2026-11-20', {})).toBe('2026-11-20 12:00:00');
  });
});

describe('hoyLocal', () => {
  it('da la fecha local en YYYY-MM-DD', () => {
    expect(hoyLocal(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('buildPayloadItem con fecha de pago', () => {
  it('manda fecha_pago solo si la etapa queda pagada', () => {
    expect(buildPayloadItem({ ...naranja, status: 3, fecha_pago: '2026-11-20' }).fecha_pago).toBe('2026-11-20');
    expect(buildPayloadItem({ ...naranja, status: 2, fecha_pago: '2026-11-20' })).not.toHaveProperty('fecha_pago');
    expect(buildPayloadItem({ ...naranja, status: 3 })).not.toHaveProperty('fecha_pago');
  });
});
