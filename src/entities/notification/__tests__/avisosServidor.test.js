import { describe, it, expect } from 'vitest';
import { FALLOS_PARA_DEJAR_DE_USARLO, SIN_RESPUESTA, conFallo, conRespuesta, textosDeAnuncio } from '../model/avisosServidor';

const respuesta = (extra = {}) => ({
  firma: 'a',
  categorias: ['viaje_despacho'],
  al_dia: ['despacho', 'documentos-viaje', 'diesel'],
  avisos: [{ id: 'despacho-1', fuente: 'despacho' }, { id: 'documentos-1-2', fuente: 'documentos-viaje' }],
  ...extra,
});

describe('avisos del servidor', () => {
  it('reparte los avisos por fuente y deja vacía la que no tiene', () => {
    const estado = conRespuesta(SIN_RESPUESTA, respuesta());
    expect(estado.fuentes.despacho.map((a) => a.id)).toEqual(['despacho-1', 'documentos-1-2']);
    expect(estado.fuentes.diesel).toEqual([]);
    expect(estado.fuentes.safety).toBeUndefined();
  });

  it('no usa una fuente si le falta una de sus partes', () => {
    expect(conRespuesta(SIN_RESPUESTA, respuesta({ al_dia: ['despacho'] })).fuentes.despacho).toBeUndefined();
  });

  it('sin cambios conserva el mismo estado, para no volver a pintar', () => {
    const estado = conRespuesta(SIN_RESPUESTA, respuesta());
    expect(conRespuesta(estado, { firma: 'a', sin_cambios: true })).toBe(estado);
  });

  it('conserva las categorías si no cambiaron, para que un aviso nuevo sí se anuncie', () => {
    const estado = conRespuesta(SIN_RESPUESTA, respuesta());
    expect(conRespuesta(estado, respuesta({ firma: 'b', avisos: [] })).categorias).toBe(estado.categorias);
    expect(conRespuesta(estado, respuesta({ firma: 'c', categorias: ['otra'] })).categorias).not.toBe(estado.categorias);
  });

  it('si el servidor todavía no tiene la operación, la app calcula como antes', () => {
    const estado = conFallo(SIN_RESPUESTA);
    expect(estado).toMatchObject({ listo: true, categorias: null, fuentes: {} });
    expect(conFallo(estado)).toBe(estado);
  });

  it('aguanta fallos sueltos y solo deja de usarlo si se repiten', () => {
    let estado = conRespuesta(SIN_RESPUESTA, respuesta());
    for (let i = 1; i < FALLOS_PARA_DEJAR_DE_USARLO; i += 1) estado = conFallo(estado);
    expect(estado.fuentes.despacho).toHaveLength(2);
    expect(conFallo(estado)).toMatchObject({ listo: true, categorias: null, fuentes: {}, firma: '' });
  });

  it('junta en un solo anuncio cuando llegan muchos', () => {
    const avisos = [1, 2, 3, 4].map((n) => ({ titulo: `T${n}`, subtitulo: 's' }));
    expect(textosDeAnuncio(avisos)).toEqual(['4 avisos nuevos en la campana']);
    expect(textosDeAnuncio(avisos.slice(0, 2))).toEqual(['T1 · s', 'T2 · s']);
  });
});
