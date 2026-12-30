import React, { useSyncExternalStore } from 'react';
import { escucharConexion, sinConexion } from '../utils/conexion';

const AvisoSinConexion = () => {
  const caida = useSyncExternalStore(escucharConexion, sinConexion);
  if (!caida) return null;

  return (
    <div role="status" className="border-b border-(--amber-200) bg-(--amber-50) px-4 py-2 text-sm text-(--amber-900) lg:px-7">
      Sin conexión con el servidor. Los datos en pantalla pueden no estar al día y los cambios no se guardarán.
    </div>
  );
};

export default AvisoSinConexion;
