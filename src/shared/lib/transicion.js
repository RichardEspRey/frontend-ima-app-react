import { flushSync } from 'react-dom';

/**
 * Aplica un cambio de pantalla completo con un fundido.
 *
 * Usa la transición nativa del navegador: toma una foto de lo que había y la desvanece
 * sobre lo nuevo, sin animar cada pieza. Donde no existe, o si la persona pidió menos
 * movimiento, el cambio se aplica directo.
 *
 * @param {Function} cambio Lo que cambia el estado. Se ejecuta siempre, una vez.
 * @returns {Promise.<void>} Se cumple cuando el cambio ya está aplicado.
 */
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
