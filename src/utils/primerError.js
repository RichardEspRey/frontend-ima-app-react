import { sacudir } from '../components/ui/animar';

const APERTURA_MS = 240;

export const irAlPrimerError = (contenedor) => {
  const campo = contenedor?.querySelector('[data-error]');
  if (!campo) return;
  contenedor.querySelectorAll('[data-error]').forEach(sacudir);
  const mostrar = () => campo.scrollIntoView({ block: 'center', behavior: 'smooth' });
  campo.querySelector('input, textarea, button')?.focus({ preventScroll: true });
  if (campo.closest('.ImaCollapse-root:not(.extendido)')) setTimeout(mostrar, APERTURA_MS);
  else mostrar();
};

export const marcaDeError = (error) => ({ error: Boolean(error), helperText: error || undefined, 'data-error': error ? '' : undefined });
