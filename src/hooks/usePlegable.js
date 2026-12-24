import { useState } from 'react';

export const usePlegable = (errores) => {
  const [plegada, setPlegada] = useState(false);
  const conErrores = Object.values(errores ?? {}).some(Boolean);
  if (conErrores && plegada) setPlegada(false);
  return { abierta: !plegada || conErrores, alternar: () => setPlegada((p) => !p), abrir: () => setPlegada(false) };
};
