import { useState } from 'react';
import { documentoAdjunto } from '../../utils/documentosViaje';
import { separarDocumentos } from './piezasEtapa';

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
