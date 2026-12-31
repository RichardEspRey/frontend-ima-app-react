import { format, parseISO } from 'date-fns';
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

export const viajeParaGuardar = ({ op, tripId, datos, etapas, eliminadas = [] }) => {
  const fd = new FormData();
  fd.append('op', op);
  fd.append('trip_id', tripId);
  fd.append('trip_number', datos.trip_number || '');
  fd.append('return_date', datos.return_date ? format(datos.return_date, 'yyyy-MM-dd') : '');
  Object.entries(datos).forEach(([k, v]) => { if (!['status', 'trip_number', 'return_date'].includes(k)) fd.append(k, v || ''); });

  const etapasJson = etapas.map((etapa) => {
    const docsMeta = Object.entries(etapa.documentos || {}).map(([tipo, data]) => ({
      tipo_documento: tipo, document_id: data?.document_id, fileName: data?.fileName, vencimiento: data?.vencimiento, hasNewFile: data?.hasNewFile
    })).filter((d) => d.fileName);

    const stopsJson = (etapa.stops_in_transit || []).map((stop, i) => ({
      stop_id: String(stop.stop_id).startsWith('new') ? null : stop.stop_id, location: stop.location, stop_order: i + 1, time_of_delivery: stop.time_of_delivery,
      bl_firmado_doc: stop.bl_firmado_doc ? { document_id: stop.bl_firmado_doc.document_id, fileName: stop.bl_firmado_doc.fileName, hasNewFile: stop.bl_firmado_doc.hasNewFile } : null
    }));

    return {
      trip_stage_id: String(etapa.trip_stage_id).startsWith('new') ? null : etapa.trip_stage_id, stage_number: etapa.stage_number, stageType: etapa.stageType,
      origin: etapa.origin, destination: etapa.destination, zip_code_origin: etapa.zip_code_origin, zip_code_destination: etapa.zip_code_destination,
      loading_date: etapa.loading_date ? format(etapa.loading_date, 'yyyy-MM-dd') : null, delivery_date: etapa.delivery_date ? format(etapa.delivery_date, 'yyyy-MM-dd') : null,
      date_of_departure: etapa.date_of_departure ? format(etapa.date_of_departure, 'yyyy-MM-dd') : null,
      company_id: etapa.company_id, travel_direction: etapa.travel_direction, warehouse_origin_id: etapa.warehouse_origin_id, warehouse_destination_id: etapa.warehouse_destination_id,
      ci_number: etapa.ci_number, rate_tarifa: etapa.rate_tarifa, millas_pcmiller: etapa.millas_pcmiller, millas_pcmiller_practicas: etapa.millas_pcmiller_practicas,
      comments: etapa.comments, time_of_delivery: etapa.time_of_delivery, estatus: etapa.estatus, documentos: docsMeta, stops_in_transit: stopsJson
    };
  });

  fd.append('etapas', JSON.stringify(etapasJson));

  etapas.forEach((etapa, idx) => {
    Object.entries(etapa.documentos || {}).forEach(([type, data]) => {
      if (data?.hasNewFile) { fd.append(`etapa_${idx}_doc_type_${type}_file`, data.file, data.fileName); if (data.document_id) fd.append(`etapa_${idx}_doc_type_${type}_replace_id`, data.document_id); }
    });
    (etapa.stops_in_transit || []).forEach((stop, sIdx) => {
      if (stop.bl_firmado_doc?.hasNewFile) { fd.append(`etapa_${idx}_stop_${sIdx}_bl_firmado_file`, stop.bl_firmado_doc.file, stop.bl_firmado_doc.fileName); if (stop.bl_firmado_doc.document_id) fd.append(`etapa_${idx}_stop_${sIdx}_bl_firmado_replace_id`, stop.bl_firmado_doc.document_id); }
    });
  });

  if (eliminadas.length) fd.append('deleted_stage_ids', JSON.stringify(eliminadas));
  return fd;
};
