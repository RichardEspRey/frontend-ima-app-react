import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CircleNotchIcon } from '@phosphor-icons/react/dist/csr/CircleNotch';
import { cn } from './clases';
import { animar, seguirCarga } from './animar';

/**
 * La palomita de la app. Con la clase `se-dibuja` se traza al aparecer.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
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

/**
 * Lo de adentro de un botón: su texto o, mientras carga, el indicador y la palomita.
 * 
 * El texto sigue ocupando su lugar para que el botón no cambie de ancho.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} props.cargando Si la petición está en curso.
 * @param {string} [props.texto] Lo que oye un lector de pantalla mientras carga.
 * @param {object} props.children El contenido en reposo.
 * @returns {object} La pieza.
 */
export const ContenidoBoton = ({ cargando, texto = 'Guardando…', children }) =>
  cargando ? <><span className="boton-oculto">{children}</span><Avance texto={texto} /></> : children;

/**
 * Una cifra que se asoma cuando cambia. La primera vez no se mueve.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {(string|number)} props.children La cifra.
 * @returns {object} La pieza.
 */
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
