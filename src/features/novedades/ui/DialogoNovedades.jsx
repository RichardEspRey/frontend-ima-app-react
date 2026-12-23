import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '../../../shared/ui/piezas';
import { version as instalada } from '../../../../package.json';
import { fechaLarga } from '../../../entities/user';
import { COLOR, DARK_BTN_SX } from '../../../shared/ui';
import { NOVEDADES } from '../model/notas';
import { marcarVista, novedadesPendientes, versionVista } from '../model/novedades';

/**
 * La ventana con lo nuevo de una o varias versiones.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.open Si se ve.
 * @param {Function} props.onClose Se llama al cerrarla.
 * @param {Array} [props.notas] Las notas a enseñar; por omisión, todas.
 * @returns {object} La ventana.
 */
export const DialogoNovedades = ({ open, onClose, notas = NOVEDADES }) => (
  <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
    <DialogTitle>Novedades</DialogTitle>
    <DialogContent dividers>
      <Stack spacing={4}>
        {notas.map((nota) => (
          <Box key={nota.version}>
            <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 1.5 }}>
              <Typography fontWeight={650} color={COLOR.TINTA}>Versión {nota.version}</Typography>
              <Typography variant="caption" color={COLOR.APAGADO}>{fechaLarga(nota.fecha)}</Typography>
            </Stack>
            <Stack spacing={1.75}>
              {nota.cambios.map((cambio) => (
                <Box key={cambio.titulo}>
                  <Typography variant="body2" fontWeight={650} color={COLOR.TINTA}>{cambio.titulo}</Typography>
                  <Typography variant="body2" color={COLOR.TEXTO}>{cambio.texto}</Typography>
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

/**
 * Enseña una sola vez, a cada persona, lo nuevo de la versión que se instaló.
 *
 * @param {object} props Propiedades del componente.
 * @param {(string|number)} props.usuarioId La persona con la sesión.
 * @returns {(object|null)} La ventana, o `null` si no hay nada nuevo.
 */
export const AvisoNovedades = ({ usuarioId }) => {
  const [notas, setNotas] = useState(() => novedadesPendientes(NOVEDADES, { instalada, vista: versionVista(usuarioId) }));
  if (notas.length === 0) return null;
  return <DialogoNovedades open notas={notas} onClose={() => { marcarVista(usuarioId, instalada); setNotas([]); }} />;
};
