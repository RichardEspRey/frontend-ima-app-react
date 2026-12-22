import React, { useSyncExternalStore } from 'react';
import { Box } from '@mui/material';
import { escucharConexion, sinConexion } from '../utils/conexion';

const AvisoSinConexion = () => {
  const caida = useSyncExternalStore(escucharConexion, sinConexion);
  if (!caida) return null;

  return (
    <Box role="status" sx={{ px: { xs: 2, md: 4 }, py: 1, bgcolor: '#fef3c7', color: '#78350f', borderBottom: '1px solid #fcd34d', fontSize: '0.875rem' }}>
      Sin conexión con el servidor. Los datos en pantalla pueden no estar al día y los cambios no se guardarán.
    </Box>
  );
};

export default AvisoSinConexion;
