export const irAlPrimerError = (contenedor) => {
  const campo = contenedor?.querySelector('[data-error]');
  if (!campo) return;
  campo.scrollIntoView({ block: 'center', behavior: 'smooth' });
  campo.querySelector('input, textarea, button')?.focus({ preventScroll: true });
};

export const marcaDeError = (error) => ({ error: Boolean(error), helperText: error || undefined, 'data-error': error ? '' : undefined });
