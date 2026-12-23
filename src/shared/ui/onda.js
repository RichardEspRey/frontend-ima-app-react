const DURACION = 480;

/**
 * Pinta una onda en el botón presionado, desde el punto del clic.
 *
 * Se pone en `onPointerDown` del contenedor y sirve para todos sus botones, que deben
 * llevar `relative overflow-hidden`. No hace nada si la persona pidió menos movimiento.
 *
 * @param {object} evento El evento del puntero.
 * @returns {void}
 */
export const pintarOnda = (evento) => {
  const boton = evento.target.closest?.('button');
  if (!boton || evento.button !== 0 || typeof boton.animate !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const caja = boton.getBoundingClientRect();
  const x = evento.clientX - caja.left;
  const y = evento.clientY - caja.top;
  const radio = Math.hypot(Math.max(x, caja.width - x), Math.max(y, caja.height - y));
  const onda = document.createElement('span');
  onda.setAttribute('aria-hidden', 'true');
  onda.style.cssText = `position:absolute;left:${x - radio}px;top:${y - radio}px;width:${radio * 2}px;height:${radio * 2}px;border-radius:50%;background:currentColor;pointer-events:none;`;
  boton.appendChild(onda);
  const animacion = onda.animate(
    [
      { transform: 'scale(0.1)', opacity: 0.26 },
      { transform: 'scale(1)', opacity: 0.18, offset: 0.6 },
      { transform: 'scale(1)', opacity: 0 },
    ],
    { duration: DURACION, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
  );
  animacion.onfinish = () => onda.remove();
  animacion.oncancel = () => onda.remove();
};
