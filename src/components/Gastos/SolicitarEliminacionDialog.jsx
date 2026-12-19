import { useEffect, useState } from 'react';
import {
  Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography,
} from '@mui/material';
import { toast } from 'react-toastify';
import { LARGO_MAXIMO_MOTIVO, MOTIVOS_SUGERIDOS, validarMotivo } from '../../utils/solicitudesGastos';
import { solicitarEliminacion } from '../../services/solicitudesGastos';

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
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={Boolean(gasto)} onClose={enviando ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>Solicitar eliminar el gasto #{gasto?.id_gasto}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="#64748b" sx={{ mb: 2 }}>
          El gasto no se borra todavía: quien revisa los gastos verá tu motivo y lo aprobará o rechazará. Te llegará un aviso con la respuesta.
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
          {MOTIVOS_SUGERIDOS.map((sugerido) => (
            <Chip
              key={sugerido}
              label={sugerido}
              size="small"
              variant="outlined"
              onClick={() => { setMotivo((actual) => (actual.trim() ? `${actual.trim()}. ${sugerido}` : sugerido)); setError(''); }}
              sx={{ fontWeight: 600 }}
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
          helperText={error || `${motivo.trim().length}/${LARGO_MAXIMO_MOTIVO}`}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={enviando} sx={{ textTransform: 'none', fontWeight: 600, color: '#475569' }}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={enviar}
          disabled={enviando}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, bgcolor: '#b45309', boxShadow: 'none', '&:hover': { bgcolor: '#92400e' } }}
        >
          {enviando ? 'Enviando…' : 'Enviar solicitud'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SolicitarEliminacionDialog;
