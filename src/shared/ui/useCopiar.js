import { useCallback, useEffect, useState } from 'react';

const COPIADO_MS = 1600;

/**
 * Copia un texto y recuerda un momento que ya se copió.
 *
 * @returns {Array} `[copiado, copiar]`; `copiar(texto)` falla si el portapapeles no deja.
 */
export const useCopiar = () => {
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    if (!copiado) return undefined;
    const id = setTimeout(() => setCopiado(false), COPIADO_MS);
    return () => clearTimeout(id);
  }, [copiado]);
  const copiar = useCallback(async (texto) => {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
  }, []);
  return [copiado, copiar];
};
