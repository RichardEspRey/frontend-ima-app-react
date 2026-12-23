import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { Boton } from './controles/boton';
import { escucharConexion, estadoConexion, olvidarCopiasVistas } from '../api/conexion';
import { momentoDeCopia } from '../lib/fechas';

/**
 * Franja que aparece sin conexión o cuando la pantalla enseña información guardada.
 *
 * Se quita sola al volver la conexión, salvo que haya copias a la vista: entonces ofrece
 * actualizar en vez de hacerlo, para no perder lo que se esté capturando.
 *
 * @returns {(object|null)} La franja, o nada si todo está al día.
 */
export const AvisoSinConexion = () => {
  const { caida, copiaDesde, volvio } = useSyncExternalStore(escucharConexion, estadoConexion);
  const { pathname } = useLocation();

  useEffect(() => { olvidarCopiasVistas(); }, [pathname]);

  if (!caida && copiaDesde === null) return null;

  const momento = copiaDesde === null ? '' : momentoDeCopia(copiaDesde).replace(/\.$/, '');
  let mensaje = 'Sin conexión con el servidor. Los datos en pantalla pueden no estar al día. Las ediciones de viajes quedan en espera; lo demás no se guardará.';
  if (volvio) mensaje = `Ya hay conexión. Esta pantalla muestra información guardada ${momento}. Si estabas capturando algo, guárdalo antes de actualizar.`;
  else if (momento) mensaje = `Sin conexión. Estás viendo información guardada ${momento}. Las ediciones de viajes quedan en espera; lo demás no se guardará hasta que vuelva la conexión.`;

  return (
    <div role="status" className="flex items-center justify-between gap-4 border-b border-(--amber-200) bg-(--amber-50) px-4 py-2 text-sm text-(--amber-900) lg:px-7">
      <span>{mensaje}</span>
      {volvio && <Boton size="sm" variant="contorno" onClick={() => window.location.reload()}>Actualizar</Boton>}
    </div>
  );
};
