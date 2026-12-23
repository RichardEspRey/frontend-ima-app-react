import { describe, expect, it } from 'vitest';
import { documentoAdjunto, documentosParaEditar, nombreDocumento, tieneArchivo, vigenciaDocumento } from '../model/documentos';

const ids = (lista) => lista.map((d) => d.id);

describe('documentos de viaje', () => {
  it('usa nombres legibles y conserva los tipos que no conoce', () => {
    expect(nombreDocumento('orden_de_retiro')).toBe('Orden de retiro');
    expect(nombreDocumento('DTOPS')).toBe('DTOPS');
    expect(nombreDocumento('prueba_de_entrega')).toBe('prueba de entrega');
  });

  it('oculta CI e invoice a quien no factura', () => {
    const etapa = { stageType: 'borderCrossing', documentos: { ima_invoice: null, ci: null, doda: null } };
    expect(ids(documentosParaEditar(etapa))).toEqual(['doda']);
    expect(ids(documentosParaEditar(etapa, { puedeFacturar: true }))).toEqual(['ima_invoice', 'ci', 'doda']);
  });

  it('en viaje normal quita lo que no aplica, pero no esconde un archivo ya subido', () => {
    const etapa = { stageType: 'normalTrip', documentos: { doda: null, entry: { fileName: 'e.pdf' }, bl: null } };
    expect(documentosParaEditar(etapa).map((d) => [d.id, d.soloVer])).toEqual([['entry', true], ['bl', false]]);
  });

  it('una etapa sin documentos da una lista vacía', () => {
    expect(documentosParaEditar({ stageType: 'normalTrip' })).toEqual([]);
  });

  it('un documento sin nombre ni archivo no cuenta como subido', () => {
    expect(tieneArchivo(null)).toBe(false);
    expect(tieneArchivo({ fileName: '' })).toBe(false);
    expect(tieneArchivo({ serverPath: 'x/a.pdf' })).toBe(true);
  });

  it('arma el adjunto de la tabla con su archivo del servidor', () => {
    expect(documentoAdjunto({ document_id: 7, tipo_documento: 'bl', nombre_archivo: 'C:\\x\\bl 1.pdf', path_servidor_real: '/srv/9_bl.pdf' }))
      .toEqual({ id: '7', etiqueta: 'BL', doc: { fileName: 'bl 1.pdf', serverPath: '/srv/9_bl.pdf', vencimiento: null } });
  });

  it('el vencimiento no se corre de día ni inventa fechas', () => {
    expect(vigenciaDocumento('2026-12-23')).toMatch(/^Vence el 23 /);
    expect([vigenciaDocumento(null), vigenciaDocumento('0000-00-00')]).toEqual(['', '']);
  });
});
