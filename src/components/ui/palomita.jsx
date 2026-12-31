import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CircleNotchIcon } from '@phosphor-icons/react/dist/csr/CircleNotch';
import { cn } from '@/lib/utils';
import { animar, seguirCarga } from './animar';

export const Palomita = ({ className }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={cn('palomita', className)}>
    <path d="M4 10.6 8.2 14.8 16 5.8" pathLength="1" />
  </svg>
);

const Avance = ({ texto }) => {
  const [listo, setListo] = useState(false);
  useEffect(() => seguirCarga(() => setListo(true)), []);
  return (
    <span className="boton-encima">
      <span className="sr-only">{listo ? 'Listo' : texto}</span>
      {listo ? <Palomita className="se-dibuja" /> : <CircleNotchIcon className="animate-spin" />}
    </span>
  );
};

export const ContenidoBoton = ({ cargando, texto = 'Guardando…', children }) =>
  cargando ? <><span className="boton-oculto">{children}</span><Avance texto={texto} /></> : children;

export const Cifra = ({ children }) => {
  const nodo = useRef(null);
  const previa = useRef(children);
  useLayoutEffect(() => {
    if (previa.current === children) return;
    previa.current = children;
    animar(nodo.current, [{ opacity: 0, transform: 'translateY(35%)' }, { opacity: 1, transform: 'none' }], 240);
  }, [children]);
  return <span ref={nodo} className="inline-block">{children}</span>;
};
