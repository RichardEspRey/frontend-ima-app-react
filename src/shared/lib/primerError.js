import { sacudir } from '../ui/animar';

/** Lo que tarda en abrirse una sección plegada; antes de eso la posición del campo no es la final. */
const APERTURA_MS = 240;

/**
 * Lleva a la persona al primer campo con error: lo pone a la vista y con el cursor,
 * y sacude todos los que faltan.
 *
 * Los campos con error se marcan con `data-error`; `CampoValidado` ya lo hace.
 *
 * @param {(Element|null)} contenedor Dónde buscar.
 */
export const irAlPrimerError = (contenedor) => {
  const campo = contenedor?.querySelector('[data-error]');
  if (!campo) return;
  contenedor.querySelectorAll('[data-error]').forEach(sacudir);
  const mostrar = () => campo.scrollIntoView({ block: 'center', behavior: 'smooth' });
  campo.querySelector('input, textarea, button')?.focus({ preventScroll: true });
  if (campo.closest('.ImaCollapse-root:not(.extendido)')) setTimeout(mostrar, APERTURA_MS);
  else mostrar();
};

/**
 * Las propiedades que ponen un `TextField` en rojo, con su mensaje abajo.
 *
 * @param {(string|null|undefined)} error Qué está mal.
 * @returns {object} Las propiedades para el campo.
 */
export const marcaDeError = (error) => ({ error: Boolean(error), helperText: error || undefined, 'data-error': error ? '' : undefined });
