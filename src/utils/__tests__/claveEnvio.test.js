import { afterEach, describe, expect, it, vi } from 'vitest';
import { nuevaClaveEnvio } from '../claveEnvio';
import { crearGasto, crearOrden, crearPendienteManual } from '../../services/mantenimiento';
import { crearGastoDtops } from '../../services/gastoDtops';

const FORMATO_DEL_SERVIDOR = /^[A-Za-z0-9-]{8,64}$/;

const responder = () => {
  const enviados = [];
  vi.stubGlobal('fetch', vi.fn(async (_url, { body }) => {
    enviados.push(body);
    return new Response(JSON.stringify({ status: 'success', id_gasto: 5 }));
  }));
  return enviados;
};

afterEach(() => vi.unstubAllGlobals());

describe('clave de envío', () => {
  it('no se repite y la acepta el servidor, también sin randomUUID', () => {
    expect(nuevaClaveEnvio()).not.toBe(nuevaClaveEnvio());
    expect(nuevaClaveEnvio()).toMatch(FORMATO_DEL_SERVIDOR);
    vi.stubGlobal('crypto', {});
    expect(nuevaClaveEnvio()).toMatch(FORMATO_DEL_SERVIDOR);
  });

  it('el gasto de una orden manda la misma clave en cada intento', async () => {
    const enviados = responder();
    const gasto = { clave: 'clave-123', pais: 'US', conceptos: [{ descripcion: 'Filtro', cantidad: 1, precio_unitario: 5 }] };
    await crearGasto({ gasto, usuarioId: 1 });
    await crearGasto({ gasto, usuarioId: 1 });
    expect(enviados.map((b) => b.get('clave_envio'))).toEqual(['clave-123', 'clave-123']);
  });

  it('el gasto del DTOPS solo manda clave si la tiene', async () => {
    const enviados = responder();
    const datos = { monto: 5, fecha: '2026-12-26', tripNumber: '1050', usuarioId: 1, clasificacion: {} };
    await crearGastoDtops({ ...datos, claveEnvio: 'clave-456' });
    await crearGastoDtops(datos);
    expect(enviados.map((b) => b.get('clave_envio'))).toEqual(['clave-456', null]);
  });

  it('la orden y la reparación pendiente solo mandan clave si la tienen', async () => {
    const enviados = responder();
    const orden = { unidadTipo: 'camion', unidadId: 3, fecha: '2026-12-26', servicios: [], usuarioId: 1 };
    const pendiente = { unidadTipo: 'camion', unidadId: 3, descripcion: 'Freno', usuarioId: 1 };
    await crearOrden({ ...orden, claveEnvio: 'clave-789' });
    await crearOrden(orden);
    await crearPendienteManual({ ...pendiente, claveEnvio: 'clave-790' });
    await crearPendienteManual(pendiente);
    expect(enviados.map((b) => b.get('clave_envio'))).toEqual(['clave-789', null, 'clave-790', null]);
  });
});
