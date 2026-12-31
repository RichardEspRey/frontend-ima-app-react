import { useRef } from 'react';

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
