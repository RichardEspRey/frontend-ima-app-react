import { useEffect, useState } from 'react';
import {
  Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography,
} from '@mui/material';
import { toast } from 'react-toastify';
import { LARGO_MAXIMO_MOTIVO, MOTIVOS_SUGERIDOS, validarMotivo } from '../../utils/solicitudesGastos';
import { solicitarEliminacion } from '../../services/solicitudesGastos';
import { DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX } from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';

const SolicitarEliminacionDialog = ({ gasto, onClose, onEnviada }) => {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setMotivo('');
    setError('');
  }, [gasto?.id_gasto]);

  const enviar = async () => {
    const validado = validarMotivo(motivo);
    if (!validado.ok) {
      setError(validado.error);
      return;
    }
    setEnviando(true);
    try {
      await solicitarEliminacion(gasto.id_gasto, validado.motivo);
      toast.success('Solicitud enviada. Quien revisa los gastos la verá en Solicitudes.');
      onEnviada?.(gasto.id_gasto);
      onClose();
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={Boolean(gasto)} onClose={enviando ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="h6" fontWeight={800} color="#0f172a">Solicitar eliminar el gasto #{gasto?.id_gasto}</Typography>
        <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
          El gasto no se borra todavía: quien revisa los gastos verá tu motivo y lo aprobará o rechazará. Te llegará un aviso con la respuesta.
        </Typography>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
          {MOTIVOS_SUGERIDOS.map((sugerido) => (
            <Chip
              key={sugerido}
              label={sugerido}
              size="small"
              variant="outlined"
              onClick={() => { setMotivo((actual) => (actual.trim() ? `${actual.trim()}. ${sugerido}` : sugerido)); setError(''); }}
              sx={{ fontWeight: 600, bgcolor: '#fff' }}
            />
          ))}
        </Stack>
        <TextField
          id="motivo-eliminacion"
          label="¿Por qué hay que eliminarlo?"
          placeholder="Ej. Está duplicado con el gasto #1701, se capturó dos veces."
          value={motivo}
          onChange={(e) => { setMotivo(e.target.value.slice(0, LARGO_MAXIMO_MOTIVO)); setError(''); }}
          multiline
          minRows={3}
          fullWidth
          autoFocus
          error={Boolean(error)}
          sx={{ bgcolor: '#fff' }}
          helperText={error || `${motivo.trim().length}/${LARGO_MAXIMO_MOTIVO}`}
        />
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onClose} disabled={enviando} sx={GHOST_BTN_SX}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={enviar}
          disabled={enviando}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 3, py: 1.1, bgcolor: '#b45309', boxShadow: 'none', '&:hover': { bgcolor: '#92400e', boxShadow: 'none' } }}
        >
          {enviando ? 'Enviando…' : 'Enviar solicitud'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SolicitarEliminacionDialog;
