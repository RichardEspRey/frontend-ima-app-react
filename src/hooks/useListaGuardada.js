import { useCallback, useEffect, useRef, useState } from 'react';
import { consultarLista, esReciente, listaRecordada } from '../utils/listasGuardadas';

const estadoDe = (clave) => ({ clave, datos: listaRecordada(clave), pidiendo: !esReciente(clave), error: null });

export const useListaGuardada = (clave, pedir, { activa = true } = {}) => {
  const [estado, setEstado] = useState(() => estadoDe(clave));
  const vigente = estado.clave === clave ? estado : estadoDe(clave);
  const actual = useRef({ clave, pedir, activa });
  const turno = useRef(0);

  useEffect(() => { actual.current = { clave, pedir, activa }; });

  const recargar = useCallback(async () => {
    const { clave: llave, pedir: consultar, activa: encendida } = actual.current;
    if (!encendida) return;
    turno.current += 1;
    const mio = turno.current;
    const poner = (parche) => {
      if (mio !== turno.current) return;
      setEstado((previo) => ({ ...(previo.clave === llave ? previo : estadoDe(llave)), ...parche }));
    };
    poner({ pidiendo: true, error: null });
    try {
      const datos = await consultarLista(llave, consultar);
      poner({ datos, pidiendo: false });
    } catch (error) {
      console.error(`No se pudo cargar «${llave}»:`, error);
      poner({ pidiendo: false, error });
    }
  }, []);

  useEffect(() => {
    if (!activa) return undefined;
    if (esReciente(clave)) setEstado(estadoDe(clave));
    else recargar();
    return () => { turno.current += 1; };
  }, [clave, activa, recargar]);

  const ajustar = useCallback((cambiar) => {
    setEstado((previo) => ({ ...previo, datos: cambiar(previo.datos) }));
  }, []);

  const hayDatos = vigente.datos !== undefined;
  const pidiendo = activa && vigente.pidiendo;
  return {
    datos: vigente.datos,
    cargando: pidiendo && !hayDatos,
    actualizando: pidiendo && hayDatos,
    error: vigente.error,
    recargar,
    ajustar,
  };
};
