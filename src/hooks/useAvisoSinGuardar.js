import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import Swal from '@/components/ui/dialogo';
import { contar } from '../utils/plural';

export const useAvisoSinGuardar = (cambios) => {
  const bloqueo = useBlocker(({ currentLocation, nextLocation }) => cambios > 0 && currentLocation.pathname !== nextLocation.pathname);
  const actual = useRef(bloqueo);
  useEffect(() => { actual.current = bloqueo; });

  useEffect(() => {
    if (bloqueo.state !== 'blocked') return;
    Swal.fire({
      icon: 'warning',
      title: '¿Salir sin guardar?',
      text: `Se perderá lo que capturaste: ${contar(cambios, 'cambio')} sin guardar.`,
      showCancelButton: true,
      confirmButtonText: 'Seguir aquí',
      cancelButtonText: 'Salir sin guardar',
    }).then(({ dismiss }) => {
      if (actual.current.state !== 'blocked') return;
      if (dismiss === Swal.DismissReason.cancel) actual.current.proceed();
      else actual.current.reset();
    });
  }, [bloqueo.state]);
};
