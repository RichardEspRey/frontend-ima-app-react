import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Typography } from '@/components/ui/piezas';
import Swal from '@/components/ui/dialogo';
import { Close as CloseIcon, SwapHoriz as SwapHorizIcon } from '../../ui/iconos';
import {
  DARK_BTN_SX, DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX, ICON_BTN_SX,
} from '../../../styles/estilosTabla';
import { contar } from '../../../utils/plural';
import { ESQUEMAS } from '../../../utils/llantas';
import { EsquemaLlantas } from './EsquemaLlantas';

const Contenido = ({ unidad, guardando, ejemplo, onCerrar, onRegistrar }) => {
  const [modoCambio, setModoCambio] = useState(false);
  const [seleccion, setSeleccion] = useState([]);

  const alternar = (p) => setSeleccion((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p].sort((a, b) => a - b)));

  const terminar = () => {
    setModoCambio(false);
    setSeleccion([]);
  };

  const confirmar = async () => {
    const { isConfirmed } = await Swal.fire({
      title: '¿Registrar cambio de llantas?',
      text: `Unidad ${unidad.unidad}: ${seleccion.map((p) => `L${p}`).join(', ')}. Las millas quedan en cero y la fecha en hoy.${ejemplo ? ' Es un ejemplo: no se guardará.' : ''}`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Registrar',
    });
    if (isConfirmed && await onRegistrar(unidad, seleccion)) terminar();
  };

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" component="span" fontWeight={650} color="var(--fg)">{ESQUEMAS[unidad.tipo].nombre} {unidad.unidad}</Typography>
            <Typography variant="body2" color="var(--fg-muted)">{ejemplo ? 'Esquema de llantas con datos de ejemplo' : 'Esquema de llantas'}</Typography>
          </Box>
          <IconButton aria-label="Cerrar" onClick={onCerrar} disabled={guardando} size="small" sx={ICON_BTN_SX}><CloseIcon fontSize="small" /></IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ ...DIALOG_CONTENT_SX, overflowX: 'auto' }}>
        <EsquemaLlantas unidad={unidad} modoCambio={modoCambio && !guardando} seleccion={seleccion} onAlternar={alternar} />
      </DialogContent>

      <DialogActions sx={{ ...DIALOG_ACTIONS_SX, justifyContent: 'space-between' }}>
        <Typography role="status" sx={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>
          {modoCambio && (seleccion.length > 0 ? contar(seleccion.length, 'llanta seleccionada', 'llantas seleccionadas') : 'Marca las llantas que se cambiaron')}
        </Typography>
        {modoCambio ? (
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={terminar} disabled={guardando} sx={GHOST_BTN_SX}>Cancelar</Button>
            <Button variant="contained" onClick={confirmar} loading={guardando} textoCargando="Registrando…" disabled={seleccion.length === 0} sx={DARK_BTN_SX}>
              Registrar cambio
            </Button>
          </Stack>
        ) : (
          <Button variant="contained" startIcon={<SwapHorizIcon />} onClick={() => setModoCambio(true)} sx={DARK_BTN_SX}>Cambiar llantas</Button>
        )}
      </DialogActions>
    </>
  );
};

export const EsquemaLlantasModal = ({ unidad, guardando, ejemplo, onCerrar, onRegistrar }) => (
  <Dialog open={Boolean(unidad)} onClose={guardando ? undefined : onCerrar} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }} aria-label="Esquema de llantas">
    {unidad && <Contenido key={unidad.id} unidad={unidad} guardando={guardando} ejemplo={ejemplo} onCerrar={onCerrar} onRegistrar={onRegistrar} />}
  </Dialog>
);
