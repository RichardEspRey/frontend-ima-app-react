import React, { useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';

const PantallaDeError = ({ titulo, mensaje, reporte, textoReintentar = 'Reintentar', onReintentar, onInicio, textoInicio = 'Ir al inicio', pantallaCompleta = false }) => {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(reporte);
      setCopiado(true);
    } catch {
      setAbierto(true);
    }
  };

  return (
    <Box
      role="alert"
      sx={{
        minHeight: pantallaCompleta ? '100vh' : '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        bgcolor: pantallaCompleta ? '#f8fafc' : 'transparent',
      }}
    >
      <Paper elevation={0} sx={{ width: '100%', maxWidth: 560, p: 4, border: '1px solid #e2e8f0', borderRadius: 2 }}>
        <Typography variant="h6" component="h1" fontWeight={700} color="#0f172a">{titulo}</Typography>
        <Typography variant="body2" color="#475569" sx={{ mt: 1 }}>{mensaje}</Typography>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mt: 3 }}>
          {onReintentar && (
            <Button variant="contained" disableElevation onClick={onReintentar} sx={{ textTransform: 'none', bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}>
              {textoReintentar}
            </Button>
          )}
          {onInicio && <Button variant="outlined" color="inherit" onClick={onInicio} sx={{ textTransform: 'none' }}>{textoInicio}</Button>}
          {reporte && <Button color="inherit" onClick={copiar} sx={{ textTransform: 'none' }}>{copiado ? 'Reporte copiado' : 'Copiar reporte'}</Button>}
        </Stack>
        {reporte && (
          <Box sx={{ mt: 3, pt: 2, borderTop: '1px solid #e2e8f0' }}>
            <Button size="small" color="inherit" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)} sx={{ textTransform: 'none', color: '#64748b', ml: -0.5 }}>
              {abierto ? 'Ocultar detalle técnico' : 'Ver detalle técnico'}
            </Button>
            {abierto && (
              <Box component="pre" sx={{ m: 0, mt: 1, p: 2, maxHeight: 240, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '0.75rem', bgcolor: '#f8fafc', color: '#475569', borderRadius: 1, userSelect: 'text' }}>
                {reporte}
              </Box>
            )}
          </Box>
        )}
      </Paper>
    </Box>
  );
};

export default PantallaDeError;
