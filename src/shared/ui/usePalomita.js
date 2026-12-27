import { useCallback, useState } from 'react';
import { palomear } from './animar';

/**
 * La palomita para botones que cargan con el `isPending` de una mutación.
 * 
 * Ese estado se apaga en cuanto responde el servidor; esto sostiene el botón hasta que
 * la palomita se vio.
 *
 * @returns {Array} `[confirmando, confirmar]`; el botón carga con `isPending || confirmando`.
 */
export const usePalomita = () => {
  const [confirmando, setConfirmando] = useState(false);
  const confirmar = useCallback(async () => {
    setConfirmando(true);
    await palomear();
    setConfirmando(false);
  }, []);
  return [confirmando, confirmar];
};
