import { useEffect, useState } from 'react';

/**
 * Los tamaños que se ofrecen, en porcentaje.
 *
 * @type {number[]}
 */
export const TAMANOS = [67, 75, 80, 90, 100, 110, 125, 150];

/**
 * Indica si la app puede cambiar su tamaño: solo la instalada, no el navegador.
 *
 * @returns {boolean} `true` si se puede.
 */
export const puedeCambiarZoom = () => typeof window.electron?.zoomActual === 'function';

/**
 * El tamaño en que se ve la app y cómo cambiarlo.
 *
 * Lo guarda `electron.cjs`, por persona y por computadora, y es el mismo valor del menú
 * «Zoom»: si cambia desde ahí, aquí también se actualiza.
 *
 * @returns {Array} El porcentaje actual (`null` mientras no se sabe) y la función que lo cambia.
 */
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
