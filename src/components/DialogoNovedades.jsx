import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@/components/ui/piezas';
import { version as instalada } from '../../package.json';
import { NOVEDADES } from '../config/novedades';
import { fechaLarga } from '../utils/perfil';
import { marcarVista, novedadesPendientes, versionVista } from '../utils/novedades';
import { DARK_BTN_SX } from '../styles/estilosTabla';

export const DialogoNovedades = ({ open, onClose, notas = NOVEDADES }) => (
  <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
    <DialogTitle>Novedades</DialogTitle>
    <DialogContent dividers>
      <Stack spacing={4}>
        {notas.map((nota) => (
          <Box key={nota.version}>
            <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 1.5 }}>
              <Typography fontWeight={650} color="var(--fg)">Versión {nota.version}</Typography>
              <Typography variant="caption" color="var(--fg-subtle)">{fechaLarga(nota.fecha)}</Typography>
            </Stack>
            <Stack spacing={1.75}>
              {nota.cambios.map((cambio) => (
                <Box key={cambio.titulo}>
                  <Typography variant="body2" fontWeight={650} color="var(--fg)">{cambio.titulo}</Typography>
                  <Typography variant="body2" color="var(--fg-muted)">{cambio.texto}</Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        ))}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button variant="contained" onClick={onClose} sx={DARK_BTN_SX}>Entendido</Button>
    </DialogActions>
  </Dialog>
);

export const AvisoNovedades = ({ usuarioId }) => {
  const [notas, setNotas] = useState(() => novedadesPendientes(NOVEDADES, { instalada, vista: versionVista(usuarioId) }));
  if (notas.length === 0) return null;
  return <DialogoNovedades open notas={notas} onClose={() => { marcarVista(usuarioId, instalada); setNotas([]); }} />;
};
