export const irAlPrimerError = (contenedor) => {
  const campo = contenedor?.querySelector('[data-error]');
  if (!campo) return;
  campo.scrollIntoView({ block: 'center', behavior: 'smooth' });
  campo.querySelector('input, textarea, button')?.focus({ preventScroll: true });
};
