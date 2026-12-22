/**
 * En qué cambia el formulario según el tipo de viaje. Lo demás es idéntico.
 *
 * `tipoAlAgregar` del cruce va en minúsculas porque así se han guardado siempre
 * las etapas que se agregan desde esta pantalla.
 *
 * @readonly
 */
export const VARIANTES_FORMULARIO = {
  CRUCE: {
    clave: "cruce",
    tipoEtapa: "borderCrossing",
    tipoAlAgregar: "bordercrossing",
    documentos: ["doda", "entry", "manifiesto", "bl", "orden_retiro", "DTOPS", "avc", "qr_manifesto"],
    exigeRutaEnVacio: true,
    esCruce: true,
    ejemploOrigen: "Ej. Nuevo Laredo, Tamps",
    textos: {
      etapa: "Cruce fronterizo",
      documentos: "Documentación aduanal",
      arrancaConCarga: "Arranca Con carga (cruce)",
      agregar: "Agregar cruce fronterizo",
    },
  },
  NORMAL_USA: {
    clave: "normal-usa",
    tipoEtapa: "normalTrip",
    tipoAlAgregar: "normalTrip",
    documentos: ["ima_invoice", "ci", "bl", "bl_firmado", "qr_manifesto"],
    ejemploOrigen: "Ej. Laredo, TX",
    textos: {
      etapa: "Viaje normal",
      documentos: "Documentación",
      arrancaConCarga: "Arranca Con carga",
      agregar: "Agregar viaje",
    },
  },
  NORMAL_MX: {
    clave: "normal-mx",
    tipoEtapa: "normalTrip",
    tipoAlAgregar: "normalTrip",
    documentos: ["carta_porte", "fianza", "qr_manifesto"],
    ejemploOrigen: "Ej. Nuevo Laredo, Tamps",
    textos: {
      etapa: "Viaje normal",
      documentos: "Documentación",
      arrancaConCarga: "Arranca Con carga",
      agregar: "Agregar viaje",
    },
  },
}

/**
 * El primer dato que falta para poder guardar las etapas.
 *
 * Una etapa vacía solo se revisa en el cruce: en los viajes normales nunca se ha
 * exigido su origen ni su destino.
 *
 * @param {Array} etapas Las etapas del formulario.
 * @param {object} variante Un valor de {@link VARIANTES_FORMULARIO}.
 * @returns {(string|null)} El aviso para la persona, o `null` si está completo.
 */
export function faltanteDeEtapas(etapas, variante) {
  for (const [i, etapa] of etapas.entries()) {
    if (etapa.stageType === "emptyMileage") {
      if (variante.exigeRutaEnVacio && (!etapa.origin || !etapa.destination)) {
        return `Especifique origen y destino para el movimiento en vacío (etapa ${i + 1})`
      }
    } else if (!etapa.company_id || !etapa.destination || !etapa.warehouse_destination_id) {
      return `Complete compañía y destino en la etapa de carga #${i + 1}`
    }
  }
  return null
}
