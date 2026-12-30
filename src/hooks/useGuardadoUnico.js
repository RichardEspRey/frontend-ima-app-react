import { useState } from 'react';
import { crearCandado } from '../utils/candado';

const useGuardadoUnico = () => {
  const [guardando, setGuardando] = useState(false);
  const [conCandado] = useState(() => crearCandado(setGuardando));
  return { guardando, conCandado };
};

export default useGuardadoUnico;
