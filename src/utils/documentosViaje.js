const NOMBRES = {
  ima_invoice: 'IMA Invoice',
  doda: 'DODA',
  ci: 'CI',
  entry: 'Entry',
  manifiesto: 'Manifiesto',
  bl: 'BL',
  bl_firmado: 'BL firmado',
  bl_firmado_doc: 'BL firmado (copia)',
  orden_retiro: 'Orden de retiro',
  orden_de_retiro: 'Orden de retiro',
  dtops: 'DTOPS',
  avc: 'AVC',
  qr_manifesto: 'QR manifiesto',
  carta_porte: 'Carta porte',
  fianza: 'Fianza',
};

const DOCUMENTOS_DE_FACTURACION = ['ima_invoice', 'ci'];

const EN_VIAJE_NORMAL = ['ima_invoice', 'bl', 'bl_firmado', 'ci', 'qr_manifesto', 'carta_porte', 'fianza'];

export const nombreDocumento = (tipo) => {
  const texto = String(tipo ?? '');
  return NOMBRES[texto.toLowerCase()] ?? texto.replace(/_/g, ' ');
};

export const nombreArchivo = (doc) => doc?.fileName || doc?.name || '';

export const tieneArchivo = (doc) => Boolean(doc && (doc.file || doc.serverPath || nombreArchivo(doc)));

export const documentosDeEtapa = (etapa, { puedeFacturar = false } = {}) =>
  Object.entries(etapa?.documentos ?? {}).flatMap(([tipo, doc]) => {
    if (DOCUMENTOS_DE_FACTURACION.includes(tipo) && !puedeFacturar) return [];
    const aplica = etapa.stageType !== 'normalTrip' || EN_VIAJE_NORMAL.includes(tipo);
    if (!aplica && !tieneArchivo(doc)) return [];
    return [{ id: tipo, etiqueta: nombreDocumento(tipo), doc, soloVer: !aplica }];
  });

export const documentoAdjunto = (adjunto, etiqueta = nombreDocumento(adjunto.tipo_documento)) => ({
  id: String(adjunto.document_id ?? adjunto.path_servidor_real),
  etiqueta,
  doc: {
    fileName: String(adjunto.nombre_archivo ?? '').split(/[\\/]/).pop(),
    serverPath: adjunto.path_servidor_real || adjunto.nombre_archivo,
    vencimiento: adjunto.fecha_vencimiento || null,
  },
});

export const vigenciaDocumento = (vencimiento) => {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(vencimiento ?? '');
  if (!partes || partes[1] === '0000') return '';
  const fecha = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
  return `Vence el ${fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}`;
};
