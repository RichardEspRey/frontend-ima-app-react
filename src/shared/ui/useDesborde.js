import { useEffect, useRef } from 'react';

/**
 * Vigila si a una caja que se desplaza le queda contenido por ver.
 *
 * Marca la caja con `data-hay-mas`, que los estilos usan para desvanecer el borde o
 * dar sombra a la última columna. En horizontal también publica `--ancho-visible`,
 * para que el detalle de una fila mida lo que se ve y no lo que mide la tabla, y
 * reserva el ancho de la columna fija para que el foco no quede debajo de ella.
 *
 * @param {object} [opciones] Opciones.
 * @param {boolean} [opciones.vertical] Si se vigila hacia abajo y no hacia la derecha.
 * @returns {{current: (object|null)}} La referencia para la caja.
 */
export const useDesborde = ({ vertical = false } = {}) => {
  const caja = useRef(null);

  useEffect(() => {
    const nodo = caja.current;
    if (!nodo || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => {
      const falta = vertical
        ? nodo.scrollHeight - nodo.clientHeight - nodo.scrollTop
        : nodo.scrollWidth - nodo.clientWidth - nodo.scrollLeft;
      nodo.toggleAttribute('data-hay-mas', falta > 1);
      if (vertical) return;
      nodo.style.setProperty('--ancho-visible', `${nodo.clientWidth}px`);
      const fija = nodo.classList.contains('ultima-fija') && nodo.querySelector(':scope > table > thead > tr > :last-child');
      if (fija) nodo.style.scrollPaddingRight = `${fija.offsetWidth + 8}px`;
    };
    medir();
    nodo.addEventListener('scroll', medir, { passive: true });
    const vigia = new ResizeObserver(medir);
    vigia.observe(nodo);
    if (nodo.firstElementChild) vigia.observe(nodo.firstElementChild);
    return () => {
      nodo.removeEventListener('scroll', medir);
      vigia.disconnect();
    };
  }, [vertical]);

  return caja;
};
