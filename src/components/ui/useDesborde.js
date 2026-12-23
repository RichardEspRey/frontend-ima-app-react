import { useEffect, useRef } from 'react';

export const useDesborde = () => {
  const caja = useRef(null);

  useEffect(() => {
    const nodo = caja.current;
    if (!nodo || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => {
      const falta = nodo.scrollWidth - nodo.clientWidth - nodo.scrollLeft;
      nodo.toggleAttribute('data-hay-mas', falta > 1);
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
  }, []);

  return caja;
};
