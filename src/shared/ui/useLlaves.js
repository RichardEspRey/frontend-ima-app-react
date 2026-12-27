import { useRef } from 'react';

/**
 * Lleva una llave fija por renglón para listas que solo se conocen por su posición.
 * 
 * Con la posición como `key`, quitar el segundo renglón se ve como quitar el último.
 *
 * @param {number} cuantos Cuántos renglones hay.
 * @returns {object} `llave(i)` da la de un renglón; `quitar(i)` se llama justo antes de quitarlo.
 */
export const useLlaves = (cuantos) => {
  const siguiente = useRef(0);
  const llaves = useRef([]);
  while (llaves.current.length < cuantos) {
    llaves.current.push(`llave-${siguiente.current}`);
    siguiente.current += 1;
  }
  llaves.current.length = cuantos;
  return {
    llave: (i) => llaves.current[i],
    quitar: (i) => { llaves.current.splice(i, 1); },
  };
};
