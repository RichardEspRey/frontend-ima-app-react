import { useCallback, useEffect, useState } from 'react';

const COPIADO_MS = 1600;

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
