import { useEffect, useState } from 'react';

const SIN_ESTADO = { fase: 'reposo', version: null, porcentaje: 0 };
const FASES_EN_MENU = ['disponible', 'descargando', 'lista'];

/**
 * Indica si la app se puede actualizar sola: solo la instalada, no el navegador.
 *
 * @returns {boolean} `true` si se puede.
 */
export const puedeActualizar = () => typeof window.electron?.onUpdateState === 'function';

/**
 * Indica si hay una versión nueva por descargar, bajando o lista para instalar.
 *
 * @param {{fase: string}} estado En qué va la actualización.
 * @returns {boolean} `true` si el menú lateral debe enseñar el botón.
 */
export const hayActualizacion = ({ fase }) => FASES_EN_MENU.includes(fase);

/**
 * Qué dice y qué hace el botón de actualizar según en qué va la actualización.
 *
 * @param {{fase: string, version: (string|null), porcentaje: number}} estado En qué va.
 * @returns {{texto: string, accion: (string|null), nota: (string|undefined)}} El botón; sin
 * `accion` va deshabilitado.
 */
export const botonDeActualizacion = ({ fase, version, porcentaje }) => {
  switch (fase) {
    case 'buscando':
      return { texto: 'Buscando…', accion: null };
    case 'al-dia':
      return { texto: 'Buscar actualizaciones', accion: 'buscar', nota: 'Ya tienes la última versión.' };
    case 'sin-respuesta':
      return { texto: 'Buscar actualizaciones', accion: 'buscar', nota: 'No se pudo buscar. Revisa tu conexión e inténtalo de nuevo.' };
    case 'disponible':
      return { texto: /^\d/.test(version ?? '') ? `Actualizar a la ${version}` : 'Actualizar', accion: 'descargar', nota: 'Hay una versión nueva. Puedes seguir trabajando mientras se descarga.' };
    case 'descargando':
      return { texto: `Descargando… ${Math.floor(porcentaje)}%`, accion: null };
    case 'lista':
      return { texto: 'Reiniciar para instalar', accion: 'instalar', nota: 'También se instala al cerrar la app.' };
    default:
      return { texto: 'Buscar actualizaciones', accion: 'buscar' };
  }
};

/**
 * Hace lo que toca: buscar, descargar o instalar.
 *
 * @param {(string|null)} accion La acción de `botonDeActualizacion`.
 * @returns {void}
 */
export const ejecutarActualizacion = (accion) => {
  if (accion === 'buscar') window.electron?.checkForUpdates?.();
  if (accion === 'descargar') window.electron?.descargarUpdate?.();
  if (accion === 'instalar') window.electron?.instalarUpdate?.();
};

/**
 * En qué va la actualización de la app, al día con lo que hace `electron.cjs`.
 *
 * @returns {{fase: string, version: (string|null), porcentaje: number}} El estado.
 */
export const useActualizacion = () => {
  const [estado, setEstado] = useState(SIN_ESTADO);

  useEffect(() => {
    if (!puedeActualizar()) return undefined;
    let recibido = false;
    const baja = window.electron.onUpdateState((nuevo) => { recibido = true; setEstado(nuevo); });
    window.electron.estadoUpdate().then((actual) => { if (!recibido) setEstado(actual); });
    return () => { recibido = true; baja(); };
  }, []);

  return estado;
};
