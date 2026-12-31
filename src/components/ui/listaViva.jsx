import { Children, isValidElement, useLayoutEffect, useRef } from 'react';
import { useRenglonVivo } from './animar';

const Renglon = ({ cuenta, total, children }) => {
  const nodo = useRef(null);
  useRenglonVivo(nodo, cuenta, total);
  return <div ref={nodo} className="renglon-vivo">{children}</div>;
};

export const ListaViva = ({ children }) => {
  const cuenta = useRef(null);
  const hijos = Children.toArray(children).filter(isValidElement);
  useLayoutEffect(() => { cuenta.current = hijos.length; }, [hijos.length]);
  return hijos.map((hijo) => <Renglon key={hijo.key} cuenta={cuenta} total={hijos.length}>{hijo}</Renglon>);
};
