export const crearCandado = (alCambiar = () => {}) => {
  let ocupado = false;
  return async (tarea) => {
    if (ocupado) return undefined;
    ocupado = true;
    alCambiar(true);
    try {
      return await tarea();
    } finally {
      ocupado = false;
      alCambiar(false);
    }
  };
};
