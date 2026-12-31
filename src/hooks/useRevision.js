import { useEffect, useRef, useState } from 'react';
import { irAlPrimerError } from '../utils/primerError';

export const useRevision = (revision) => {
  const [intentos, setIntentos] = useState(0);
  const contenedor = useRef(null);

  useEffect(() => {
    if (intentos > 0) irAlPrimerError(contenedor.current);
  }, [intentos]);

  const hayErrores = () => {
    if (revision.total === 0) return false;
    setIntentos((n) => n + 1);
    return true;
  };

  return {
    contenedor,
    errores: intentos > 0 ? revision : null,
    faltan: intentos > 0 ? revision.total : 0,
    hayErrores,
    reiniciar: () => setIntentos(0),
  };
};
