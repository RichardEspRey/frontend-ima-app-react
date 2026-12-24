/**
 * Lleva a la persona al primer campo con error: lo pone a la vista y con el cursor.
 *
 * Los campos con error se marcan con `data-error`; `CampoValidado` ya lo hace.
 *
 * @param {(Element|null)} contenedor Dónde buscar.
 */
export const irAlPrimerError = (contenedor) => {
  const campo = contenedor?.querySelector('[data-error]');
  if (!campo) return;
  campo.scrollIntoView({ block: 'center', behavior: 'smooth' });
  campo.querySelector('input, textarea, button')?.focus({ preventScroll: true });
};

/**
 * Las propiedades que ponen un `TextField` en rojo, con su mensaje abajo.
 *
 * @param {(string|null|undefined)} error Qué está mal.
 * @returns {object} Las propiedades para el campo.
 */
export const marcaDeError = (error) => ({ error: Boolean(error), helperText: error || undefined, 'data-error': error ? '' : undefined });
