import { useMemo, useState } from 'react';

export const TAMANOS_PAGINA = [25, 50, 100];

const VACIA = [];

export const usePaginacion = (lista, { tamanos = TAMANOS_PAGINA, reiniciarCon = '' } = {}) => {
  const filas = lista ?? VACIA;
  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(tamanos[0]);
  const [clave, setClave] = useState(reiniciarCon);
  const cambioDeLista = clave !== reiniciarCon;
  if (cambioDeLista) {
    setClave(reiniciarCon);
    setPagina(0);
  }

  const ultima = Math.max(0, Math.ceil(filas.length / porPagina) - 1);
  const actual = cambioDeLista ? 0 : Math.min(pagina, ultima);
  const desde = actual * porPagina;
  const visibles = useMemo(() => filas.slice(desde, desde + porPagina), [filas, desde, porPagina]);

  return {
    visibles,
    desde,
    props: {
      pagina: actual,
      porPagina,
      total: filas.length,
      tamanos,
      onPagina: setPagina,
      onPorPagina: (cuantas) => {
        setPorPagina(cuantas);
        setPagina(0);
      },
    },
  };
};
