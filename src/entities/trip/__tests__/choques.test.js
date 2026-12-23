import { describe, expect, it } from 'vitest';
import { MIO, SUYO, etapasPorEliminar, fusionarViaje, valorComparable } from '../model/choques';
import { viajeAFormulario } from '../model/viajeFormulario';

const adjunto = (id, tipo, archivo) => ({
  document_id: id, tipo_documento: tipo, nombre_archivo: archivo, path_servidor_real: `Uploads/Trips/${archivo}`, fecha_vencimiento: null,
});

const respuesta = () => ({
  trip: { trip_id: '1', trip_number: '298', driver_id: '7', driver_nombre: 'Ana', truck_id: '10', truck_unidad: '10', caja_id: '3', caja_no_caja: '106', status: 'In Transit', country_code: 'US' },
  etapas: [
    {
      trip_stage_id: '11', stage_number: '1', stageType: 'borderCrossing', origin: 'Laredo', destination: 'Buford', rate_tarifa: '5000.00',
      delivery_date: '2026-12-21', ci_number: null, estatus: 'In Coming', comments: null, time_of_delivery: '05:00:00',
      documentos_adjuntos: [adjunto('90', 'bl', 'bl.pdf')],
      stops_in_transit: [{ stop_id: '501', location: 'Dallas', time_of_delivery: null, bl_firmado_doc: null }],
    },
    { trip_stage_id: '12', stage_number: '2', stageType: 'normalTrip', origin: 'Atlanta', destination: 'San Antonio', rate_tarifa: '2300.00', estatus: 'In Transit', documentos_adjuntos: [], stops_in_transit: [] },
  ],
});

const formulario = (cambiar = () => {}) => {
  const crudo = respuesta();
  cambiar(crudo);
  return viajeAFormulario(crudo);
};

const base = formulario();
const conMio = (cambiar) => { const mio = formulario(); cambiar(mio); return mio; };
const archivoNuevo = { fileName: 'mio.pdf', hasNewFile: true, file: {}, document_id: '90', vencimiento: null, serverPath: null };

describe('valorComparable', () => {
  it('no confunde formatos distintos del mismo dato', () => {
    expect(valorComparable('rate_tarifa', '5000.00')).toBe(valorComparable('rate_tarifa', 5000));
    expect(valorComparable('time_of_delivery', '05:00:00')).toBe('05:00');
    expect(valorComparable('delivery_date', new Date(2026, 11, 21))).toBe(valorComparable('delivery_date', '2026-12-21 00:00:00'));
    expect(valorComparable('comments', null)).toBe('');
    expect(valorComparable('ci_number', '007')).toBe('007');
  });
});

describe('fusionarViaje', () => {
  it('si nadie más lo tocó, guarda lo mío tal cual', () => {
    const mio = conMio((m) => { m.etapas[0].rate_tarifa = '5100'; });
    const r = fusionarViaje({ base, mio, suyo: formulario() });
    expect(r.choques).toEqual([]);
    expect(r.conservados).toEqual([]);
    expect(r.etapas[0].rate_tarifa).toBe('5100');
  });

  it('junta cambios de campos distintos', () => {
    const mio = conMio((m) => { m.etapas[0].delivery_date = new Date(2026, 11, 23); m.datos.driver_id = '8'; });
    const suyo = formulario((r) => { r.etapas[0].rate_tarifa = '5200'; r.trip.truck_id = '4'; r.trip.truck_unidad = '4'; });
    const r = fusionarViaje({ base, mio, suyo });
    expect(r.choques).toEqual([]);
    expect(r.etapas[0].rate_tarifa).toBe('5200');
    expect(valorComparable('delivery_date', r.etapas[0].delivery_date)).toBe('2026-12-23');
    expect(r.datos).toMatchObject({ driver_id: '8', truck_id: '4', truck_unidad: '4' });
    expect(r.conservados).toEqual(['Datos del viaje · Camión', 'Etapa 1 · Tarifa']);
  });

  it('pregunta si los dos cambiaron el mismo campo y respeta la elección', () => {
    const mio = conMio((m) => { m.etapas[0].rate_tarifa = '5100'; });
    const suyo = formulario((r) => { r.etapas[0].rate_tarifa = '5200'; });
    const { choques } = fusionarViaje({ base, mio, suyo });
    expect(choques).toEqual([{ id: 'etapa:11:rate_tarifa', donde: 'Etapa 1', etiqueta: 'Tarifa', mio: '5100', suyo: '5200' }]);
    const con = (de) => fusionarViaje({ base, mio, suyo, elecciones: { [choques[0].id]: de } });
    expect(con(MIO).etapas[0].rate_tarifa).toBe('5100');
    expect(con(SUYO).etapas[0].rate_tarifa).toBe('5200');
    expect(con(SUYO).choques).toEqual([]);
  });

  it('no pregunta si los dos pusieron lo mismo', () => {
    const mio = conMio((m) => { m.etapas[0].rate_tarifa = '5200'; });
    const suyo = formulario((r) => { r.etapas[0].rate_tarifa = '5200.00'; });
    expect(fusionarViaje({ base, mio, suyo }).choques).toEqual([]);
  });

  it('trata la caja interna y la externa como un solo dato', () => {
    const mio = conMio((m) => { m.datos.caja_id = '9'; });
    const suyo = formulario((r) => { r.trip.caja_id = null; r.trip.caja_externa_id = '77'; r.trip.caja_externa_no_caja = 'X77'; });
    const { choques } = fusionarViaje({ base, mio, suyo });
    expect(choques).toHaveLength(1);
    const r = fusionarViaje({ base, mio, suyo, elecciones: { [choques[0].id]: SUYO } });
    expect(r.datos).toMatchObject({ caja_id: '', caja_externa_id: '77' });
  });

  it('el estatus de la etapa acompaña al CI', () => {
    const suyo = formulario((r) => { r.etapas[0].ci_number = 'CI-9'; r.etapas[0].estatus = 'In Transit'; });
    const r = fusionarViaje({ base, mio: conMio((m) => { m.etapas[0].comments = 'hola'; }), suyo });
    expect(r.etapas[0]).toMatchObject({ ci_number: 'CI-9', estatus: 'In Transit', comments: 'hola' });
  });

  it('conserva el documento que subió otra persona', () => {
    const suyo = formulario((r) => { r.etapas[0].documentos_adjuntos.push(adjunto('91', 'bl_firmado', 'firmado.pdf')); });
    const r = fusionarViaje({ base, mio: conMio((m) => { m.etapas[0].documentos.bl = archivoNuevo; }), suyo });
    expect(r.choques).toEqual([]);
    expect(r.etapas[0].documentos.bl_firmado.document_id).toBe('91');
    expect(r.etapas[0].documentos.bl.hasNewFile).toBe(true);
  });

  it('si los dos subieron el mismo documento pregunta, y el mío reemplaza al suyo', () => {
    const suyo = formulario((r) => { r.etapas[0].documentos_adjuntos = [adjunto('95', 'bl', 'suyo.pdf')]; });
    const mio = conMio((m) => { m.etapas[0].documentos.bl = archivoNuevo; });
    const { choques } = fusionarViaje({ base, mio, suyo });
    expect(choques).toMatchObject([{ etiqueta: 'BL', mio: 'mio.pdf', suyo: 'suyo.pdf' }]);
    const r = fusionarViaje({ base, mio, suyo, elecciones: { [choques[0].id]: MIO } });
    expect(r.etapas[0].documentos.bl).toMatchObject({ fileName: 'mio.pdf', document_id: '95' });
  });

  it('agrega en su lugar la etapa que creó otra persona y renumera', () => {
    const suyo = formulario((r) => { r.etapas.splice(1, 0, { trip_stage_id: '13', stage_number: '2', stageType: 'emptyMileage', origin: 'Buford', destination: 'Atlanta' }); });
    const r = fusionarViaje({ base, mio: formulario(), suyo });
    expect(r.etapas.map((e) => [e.trip_stage_id, e.stage_number])).toEqual([['11', 1], ['13', 2], ['12', 3]]);
  });

  it('no duplica una etapa mía que sí se guardó aunque no llegara la respuesta', () => {
    const nueva = { stageType: 'emptyMileage', origin: 'Buford', destination: 'Atlanta' };
    const mio = conMio((m) => { m.etapas.push({ ...nueva, trip_stage_id: 'new-stage-1', stage_number: 3, documentos: {}, stops_in_transit: [] }); });
    const suyo = formulario((r) => { r.etapas.push({ ...nueva, trip_stage_id: '20', stage_number: '3' }); });
    const r = fusionarViaje({ base, mio, suyo });
    expect(r.etapas.map((e) => e.trip_stage_id)).toEqual(['11', '12', '20']);
    expect(r.choques).toEqual([]);
  });

  it('una etapa que eliminó otra persona se va si yo no la toqué', () => {
    const r = fusionarViaje({ base, mio: formulario(), suyo: formulario((c) => { c.etapas.pop(); }) });
    expect(r.etapas.map((e) => e.trip_stage_id)).toEqual(['11']);
    expect(r.choques).toEqual([]);
  });

  it('si la toqué pregunta, y al conservarla se guarda como nueva', () => {
    const mio = conMio((m) => { m.etapas[1].rate_tarifa = '1'; });
    const suyo = formulario((c) => { c.etapas.pop(); });
    const { choques } = fusionarViaje({ base, mio, suyo });
    expect(choques).toHaveLength(1);
    const con = (de) => fusionarViaje({ base, mio, suyo, elecciones: { [choques[0].id]: de } }).etapas;
    expect(con(MIO)[1].trip_stage_id).toMatch(/^new/);
    expect(con(SUYO)).toHaveLength(1);
  });

  it('pregunta si eliminé una etapa que otra persona cambió', () => {
    const mio = conMio((m) => { m.etapas.pop(); });
    const suyo = formulario((c) => { c.etapas[1].rate_tarifa = '9'; });
    const { choques } = fusionarViaje({ base, mio, suyo });
    expect(choques).toHaveLength(1);
    expect(fusionarViaje({ base, mio, suyo, elecciones: { [choques[0].id]: SUYO } }).etapas).toHaveLength(2);
    expect(fusionarViaje({ base, mio, suyo: formulario() }).etapas).toHaveLength(1);
  });

  it('las paradas se juntan igual, aunque el servidor les cambie el id', () => {
    const mio = conMio((m) => { m.etapas[0].stops_in_transit[0].time_of_delivery = '10:00'; });
    const suyo = formulario((r) => { r.etapas[0].stops_in_transit = [{ stop_id: '900', location: 'Dallas', time_of_delivery: null }, { stop_id: '901', location: 'Waco' }]; });
    const r = fusionarViaje({ base, mio, suyo });
    expect(r.choques).toEqual([]);
    expect(r.etapas[0].stops_in_transit.map((p) => [p.stop_id, p.location, p.time_of_delivery])).toEqual([['900', 'Dallas', '10:00'], ['901', 'Waco', undefined]]);
  });

  it('no agrega al viaje campos que la pantalla no edita', () => {
    expect(fusionarViaje({ base, mio: formulario(), suyo: formulario() }).datos).not.toHaveProperty('is_transnational');
  });
});

describe('etapasPorEliminar', () => {
  it('compara contra lo que hay ahora en el servidor', () => {
    expect(etapasPorEliminar([{ trip_stage_id: '1' }, { trip_stage_id: '2' }], [{ trip_stage_id: 2 }, { trip_stage_id: 'new-1' }])).toEqual(['1']);
  });
});
