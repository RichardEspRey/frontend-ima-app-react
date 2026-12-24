import { useEffect, useRef, useState } from 'react';
import { irAlPrimerError } from './primerError';

/**
 * Enseña los errores de un formulario solo después del primer intento de guardar.
 *
 * Desde ahí se van borrando conforme se corrigen, porque la revisión se vuelve a hacer
 * en cada cambio. Cada intento fallido lleva a la persona al primer campo mal.
 *
 * @param {{total: number}} revision Lo que devolvió la función que revisa el formulario.
 * @returns {{contenedor: object, errores: (object|null), faltan: number, hayErrores: Function, reiniciar: Function}} La referencia para el contenedor, lo que hay que pintar, y qué llamar al guardar y al cerrar.
 */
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
