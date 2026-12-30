import { useEffect, useRef } from 'react';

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
