import { describe, expect, it, vi } from 'vitest';
import { ESTADO, enviarEnEspera, estadoImpide } from '../../services/viajesEnEspera';
import { CAUSA, ErrorServidor } from '../errores';
import { viajeAFormulario, viajeParaGuardar } from '../viajeFormulario';

const servidor = (cambios = {}, status = 'In Transit') => ({
  trip: { trip_number: '298', driver_id: '3', truck_id: '10', status, country_code: 'US' },
  etapas: [{ trip_stage_id: '1', stage_number: '1', stageType: 'normalTrip', rate_tarifa: '5000.00', comments: '', ...cambios }],
});
const enEspera = (cambios) => {
  const base = servidor();
  const { datos, etapas } = viajeAFormulario(base);
  return { op: 'Update', tripId: '664', titulo: 'Viaje 298', base, datos, etapas: [{ ...etapas[0], ...cambios }] };
};
const guardadoBien = () => vi.fn(async () => ({ mensaje: '', invoicesPendientes: null }));

describe('enviarEnEspera', () => {
  it('junta lo que cambió otra persona durante el corte', async () => {
    const guardar = guardadoBien();
    const r = await enviarEnEspera(enEspera({ rate_tarifa: '5100' }), { obtener: async () => servidor({ comments: 'nota' }), guardar });
    expect(r.enviado).toBe(true);
    expect(r.conservados).toHaveLength(1);
    expect(guardar.mock.calls[0][0]).toMatchObject({ op: 'Update', tripId: '664', etapas: [{ rate_tarifa: '5100', comments: 'nota' }] });
  });

  it('con un choque no guarda nada y pide revisarlo', async () => {
    const guardar = guardadoBien();
    const r = await enviarEnEspera(enEspera({ rate_tarifa: '5100' }), { obtener: async () => servidor({ rate_tarifa: '5200' }), guardar });
    expect(r.cambios.estado).toBe(ESTADO.CHOQUE);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('sigue en espera si no hay red y se detiene si el viaje se finalizó', async () => {
    const sinRed = async () => { throw new ErrorServidor(CAUSA.CONEXION); };
    expect(await enviarEnEspera(enEspera({}), { obtener: sinRed })).toEqual({ sinRed: true });
    const r = await enviarEnEspera(enEspera({}), { obtener: async () => servidor({}, 'Completed') });
    expect(r.cambios.estado).toBe(ESTADO.DETENIDO);
  });

  it('si solo faltaron los invoices, no repite el viaje', async () => {
    const guardar = vi.fn(async () => ({ invoicesPendientes: [{ stage_number: '1', invoice_number: 'A' }] }));
    const { cambios } = await enviarEnEspera(enEspera({}), { obtener: async () => servidor(), guardar });
    const enviarInvoices = vi.fn(async () => ({}));
    const segundo = await enviarEnEspera({ ...enEspera({}), ...cambios }, { guardar, enviarInvoices });
    expect(segundo.enviado).toBe(true);
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(enviarInvoices).toHaveBeenCalledWith('664', cambios.invoices);
  });
});

describe('estadoImpide', () => {
  it('no bloquea un viaje que ya estaba finalizado al abrirlo', () => {
    expect(estadoImpide('Update_complete', 'Completed', 'Completed')).toBe(false);
    expect(estadoImpide('Update_complete', 'Completed', 'Almost Over')).toBe(true);
    expect(estadoImpide('UpdateUpcoming', 'In Transit', 'Up Coming')).toBe(true);
  });
});

describe('viajeParaGuardar', () => {
  it('manda los archivos nuevos por posición y las etapas nuevas sin id', () => {
    const archivo = new File(['x'], 'bl.pdf');
    const viaje = enEspera({ trip_stage_id: 'new-stage-1', documentos: { ima_invoice: { file: archivo, fileName: 'bl.pdf', hasNewFile: true } } });
    const fd = viajeParaGuardar({ ...viaje, eliminadas: ['1'] });
    expect(JSON.parse(fd.get('etapas'))[0].trip_stage_id).toBeNull();
    expect(fd.get('etapa_0_doc_type_ima_invoice_file').name).toBe('bl.pdf');
    expect(fd.get('deleted_stage_ids')).toBe('["1"]');
  });
});
