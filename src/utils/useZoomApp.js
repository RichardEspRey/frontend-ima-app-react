import { useEffect, useState } from 'react';

export const TAMANOS = [67, 75, 80, 90, 100, 110, 125, 150];

export const puedeCambiarZoom = () => typeof window.electron?.zoomActual === 'function';

export const useZoomApp = () => {
  const [zoom, setZoom] = useState(null);

  useEffect(() => {
    if (!puedeCambiarZoom()) return undefined;
    let vigente = true;
    window.electron.zoomActual().then((actual) => { if (vigente) setZoom(actual); });
    const baja = window.electron.onZoomChange(setZoom);
    return () => { vigente = false; baja(); };
  }, []);

  return [zoom, (tamano) => window.electron.zoomPersonalizado(tamano)];
};
