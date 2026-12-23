import { useState } from 'react';
import { documentoAdjunto } from '../../../entities/trip';
import { separarDocumentos } from './documentos';

/**
 * Los documentos de una etapa de la tabla y cuál se está viendo.
 *
 * El visor los recorre en el orden en que aparecen en la tarjeta: los firmados, los de
 * las paradas y los demás.
 *
 * @param {object} etapa La etapa, como viene en la lista de viajes.
 * @param {boolean} canManageInvoice Si la persona ve lo de facturación.
 * @returns {object} `{firmados, otros, deParadas, ver, visor}`; `visor` son las props de `VisorDocumentos`.
 */
export const useDocumentosDeEtapa = (etapa, canManageInvoice) => {
  const [abiertoId, setAbiertoId] = useState(null);
  const grupos = separarDocumentos(etapa, canManageInvoice);
  const firmados = grupos.firmados.map((d) => documentoAdjunto(d));
  const otros = grupos.otros.map((d) => documentoAdjunto(d));
  const paradas = Array.isArray(etapa.stops_in_transit) ? etapa.stops_in_transit : [];
  const deParadas = paradas.map((stop, i) => {
    if (!stop.bl_firmado_doc) return null;
    const documento = documentoAdjunto(stop.bl_firmado_doc, `BL firmado, parada ${stop.stop_order || i + 1}`);
    return { ...documento, id: `parada-${i}-${documento.id}` };
  });

  return {
    firmados,
    otros,
    deParadas,
    ver: setAbiertoId,
    visor: {
      documentos: [...firmados, ...deParadas.filter(Boolean), ...otros],
      abiertoId,
      onCambiar: setAbiertoId,
      onCerrar: () => setAbiertoId(null),
    },
  };
};
