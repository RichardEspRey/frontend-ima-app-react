import { parseISO } from 'date-fns';
import { initialBorderCrossingDocs, NORMAL_TRIP_DOCS_BY_COUNTRY, normalizeDocType } from './tripFormConstants';

export const plantillaDocumentos = (tipoEtapa, pais) => {
  if (tipoEtapa === 'borderCrossing') return { ...initialBorderCrossingDocs };
  if (tipoEtapa === 'normalTrip') return { ...(NORMAL_TRIP_DOCS_BY_COUNTRY[pais] || {}) };
  return {};
};

const documentoDesdeApi = (doc, sinNombre) => ({
  fileName: doc.nombre_archivo?.split(/[\\/]/).pop() || sinNombre,
  vencimiento: doc.fecha_vencimiento || null,
  file: null,
  hasNewFile: false,
  document_id: doc.document_id,
  serverPath: doc.path_servidor_real,
});

const etapaDesdeApi = (etapa, pais) => {
  const tipoEtapa = etapa.stageType || 'normalTrip';
  const documentos = plantillaDocumentos(tipoEtapa, pais);
  (Array.isArray(etapa.documentos_adjuntos) ? etapa.documentos_adjuntos : []).forEach((doc) => {
    const tipo = normalizeDocType(doc.tipo_documento);
    if (Object.hasOwn(documentos, tipo)) documentos[tipo] = documentoDesdeApi(doc, 'Archivo existente');
  });

  return {
    ...etapa,
    stageType: tipoEtapa,
    invoice_number: etapa.invoice_number || '',
    loading_date: etapa.loading_date ? parseISO(etapa.loading_date) : null,
    delivery_date: etapa.delivery_date ? parseISO(etapa.delivery_date) : null,
    date_of_departure: etapa.date_of_departure ? parseISO(etapa.date_of_departure) : null,
    documentos,
    stops_in_transit: (Array.isArray(etapa.stops_in_transit) ? etapa.stops_in_transit : []).map((parada) => ({
      ...parada,
      bl_firmado_doc: parada.bl_firmado_doc ? documentoDesdeApi(parada.bl_firmado_doc, 'Archivo') : null,
    })),
    comments: etapa.comments || '',
    time_of_delivery: etapa.time_of_delivery || '',
  };
};

export const viajeAFormulario = ({ trip, etapas }, { conTransnacional = false } = {}) => ({
  datos: {
    trip_number: trip.trip_number || '',
    driver_id: trip.driver_id || '',
    driver_id_second: trip.driver_id_second || '',
    driver_nombre: trip.driver_nombre || '',
    driver_second_nombre: trip.driver_second_nombre || '',
    truck_id: trip.truck_id || '',
    truck_unidad: trip.truck_unidad || '',
    caja_id: trip.caja_id || '',
    caja_no_caja: trip.caja_no_caja || '',
    caja_externa_id: trip.caja_externa_id || '',
    caja_externa_no_caja: trip.caja_externa_no_caja || '',
    return_date: trip.return_date ? parseISO(trip.return_date) : null,
    status: trip.status || 'In Transit',
    country_code: trip.country_code || '',
    ...(conTransnacional && {
      is_transnational: trip.is_transnational || '0',
      transnational_number: trip.transnational_number || '',
      movement_number: trip.movement_number || '',
    }),
  },
  etapas: (etapas || []).map((etapa) => etapaDesdeApi(etapa, trip.country_code)),
});
