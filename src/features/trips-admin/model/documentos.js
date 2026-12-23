/**
 * Los documentos que le faltan a un viaje, sumando los de todas sus etapas.
 *
 * La API manda el conteo y la lista por etapa; aquí se juntan y se prefija cada
 * documento con su etapa, que es lo que hace útil la lista: saber que falta un
 * BL no sirve si no se sabe de cuál de las tres etapas.
 *
 * @param {object} viaje El viaje con sus etapas.
 * @returns {{total: number, lista: Array.<string>}} Cuántos faltan y cuáles.
 */
export function documentosFaltantesDeViaje(viaje) {
  const etapas = Array.isArray(viaje?.etapas) ? viaje.etapas : []
  if (etapas.length === 0) return { total: 0, lista: [] }

  let total = 0
  const lista = []

  for (const etapa of etapas) {
    const faltantes = Number(etapa?.documentos_faltantes ?? 0)
    if (faltantes <= 0) continue

    total += faltantes
    if (Array.isArray(etapa.documentos_faltantes_lista)) {
      lista.push(...etapa.documentos_faltantes_lista.map((doc) => `E${etapa.stage_number}: ${doc}`))
    }
  }

  return { total, lista }
}

/**
 * Aparta los BL firmados del resto y oculta los de facturación a quien no puede verlos.
 *
 * @param {object} etapa La etapa.
 * @param {boolean} canManageInvoice Si la persona ve lo de facturación.
 * @returns {{firmados: Array, otros: Array}} Los documentos por grupo.
 */
export const separarDocumentos = (etapa, canManageInvoice) => {
  const adjuntos = Array.isArray(etapa.documentos_adjuntos) ? etapa.documentos_adjuntos : [];
  const tipoDe = (d) => d.tipo_documento.toLowerCase();
  return {
    firmados: adjuntos.filter((d) => tipoDe(d) === 'bl_firmado'),
    otros: adjuntos.filter((d) => {
      if (tipoDe(d) === 'bl_firmado') return false;
      return canManageInvoice || (tipoDe(d) !== 'ci' && tipoDe(d) !== 'ima_invoice');
    }),
  };
};
