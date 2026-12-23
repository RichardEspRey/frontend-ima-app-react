import { leerFecha } from '../../../shared/lib/fechas';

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

/**
 * El nombre de un tipo de documento como se le dice en la oficina.
 *
 * @param {string} tipo El tipo, como viene de la API.
 * @returns {string} El nombre; un tipo desconocido sale tal cual, sin guiones bajos.
 */
export const nombreDocumento = (tipo) => {
  const texto = String(tipo ?? '');
  return NOMBRES[texto.toLowerCase()] ?? texto.replace(/_/g, ' ');
};

/**
 * El nombre del archivo de un documento.
 *
 * @param {(object|null)} doc El documento del formulario.
 * @returns {string} El nombre, o vacío.
 */
export const nombreArchivo = (doc) => doc?.fileName || doc?.name || '';

/**
 * Si un documento ya tiene archivo, guardado o recién elegido.
 *
 * @param {(object|null)} doc El documento del formulario.
 * @returns {boolean} `true` si hay algo que ver.
 */
export const tieneArchivo = (doc) => Boolean(doc && (doc.file || doc.serverPath || nombreArchivo(doc)));

/**
 * Un documento listo para pintarse en la lista.
 *
 * @typedef {object} DocumentoDeLista
 * @property {string} id Identificador; en el editor es el tipo de documento.
 * @property {string} etiqueta Nombre visible.
 * @property {(object|null)} doc El documento del formulario, si hay.
 * @property {boolean} [soloVer] Si no se puede reemplazar.
 */

/**
 * Los documentos que le tocan a una etapa en edición.
 *
 * En viaje normal se quitan los que no aplican, pero no uno que ya tiene archivo:
 * se deja ver, sin poder reemplazarlo.
 *
 * @param {object} etapa La etapa.
 * @param {object} [opciones] Ajustes.
 * @param {boolean} [opciones.puedeFacturar=false] Si la persona ve CI e invoice.
 * @returns {Array.<DocumentoDeLista>} Los documentos, en su orden.
 */
export const documentosParaEditar = (etapa, { puedeFacturar = false } = {}) =>
  Object.entries(etapa?.documentos ?? {}).flatMap(([tipo, doc]) => {
    if (DOCUMENTOS_DE_FACTURACION.includes(tipo) && !puedeFacturar) return [];
    const aplica = etapa.stageType !== 'normalTrip' || EN_VIAJE_NORMAL.includes(tipo);
    if (!aplica && !tieneArchivo(doc)) return [];
    return [{ id: tipo, etiqueta: nombreDocumento(tipo), doc, soloVer: !aplica }];
  });

/**
 * Un documento de la tabla del Administrador, con la forma de la lista.
 *
 * @param {object} adjunto El documento como lo manda la API.
 * @param {string} [etiqueta] Nombre visible, si no basta con el del tipo.
 * @returns {DocumentoDeLista} El documento.
 */
export const documentoAdjunto = (adjunto, etiqueta = nombreDocumento(adjunto.tipo_documento)) => ({
  id: String(adjunto.document_id ?? adjunto.path_servidor_real),
  etiqueta,
  doc: {
    fileName: String(adjunto.nombre_archivo ?? '').split(/[\\/]/).pop(),
    serverPath: adjunto.path_servidor_real || adjunto.nombre_archivo,
    vencimiento: adjunto.fecha_vencimiento || null,
  },
});

/**
 * Hasta cuándo vale un documento, para leerse.
 *
 * @param {(string|null)} vencimiento La fecha, `AAAA-MM-DD`.
 * @returns {string} El texto, o vacío si no hay fecha.
 */
export const vigenciaDocumento = (vencimiento) => {
  const fecha = String(vencimiento ?? '').startsWith('0000') ? null : leerFecha(vencimiento);
  return fecha ? `Vence el ${fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}` : '';
};
