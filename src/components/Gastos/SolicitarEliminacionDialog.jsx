import { useEffect, useState } from 'react';
import {
  Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography,
} from '@/components/ui/piezas';
import { toast } from 'react-toastify';
import { LARGO_MAXIMO_MOTIVO, MOTIVOS_SUGERIDOS, validarMotivo } from '../../utils/solicitudesGastos';
import { solicitarEliminacion } from '../../services/solicitudesGastos';
import { DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX } from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';
import { palomear } from '@/components/ui/animar';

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
      await palomear();
      toast.success('Solicitud enviada a revisión.');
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
        <Typography variant="h6" fontWeight={650} color="var(--fg)">Solicitar la eliminación del gasto #{gasto?.id_gasto}</Typography>
        <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
          La solicitud será revisada antes de eliminar el gasto. Recibirás un aviso con la resolución.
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
              sx={{ fontWeight: 600, bgcolor: 'var(--surface)' }}
            />
          ))}
        </Stack>
        <TextField
          id="motivo-eliminacion"
          label="Motivo"
          placeholder="Ej. Está duplicado con el gasto #1701, se capturó dos veces."
          value={motivo}
          onChange={(e) => { setMotivo(e.target.value.slice(0, LARGO_MAXIMO_MOTIVO)); setError(''); }}
          multiline
          minRows={3}
          fullWidth
          autoFocus
          error={Boolean(error)}
          sx={{ bgcolor: 'var(--surface)' }}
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
          loading={enviando} textoCargando="Enviando…"
          sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, bgcolor: '#b45309', boxShadow: 'none', '&:hover': { bgcolor: '#92400e', boxShadow: 'none' } }}
        >
          Enviar solicitud
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SolicitarEliminacionDialog;
