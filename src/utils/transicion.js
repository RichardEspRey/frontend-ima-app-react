import { flushSync } from 'react-dom';

export const conTransicion = async (cambio) => {
  const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || document.hidden || sinMovimiento) {
    cambio();
    return;
  }
  const transicion = document.startViewTransition(() => flushSync(cambio));
  transicion.ready.catch(() => {});
  transicion.finished.catch(() => {});
  await transicion.updateCallbackDone;
};
