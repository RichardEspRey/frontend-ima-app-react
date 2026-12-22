import { useEffect, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Stack, Box,
  ToggleButtonGroup, ToggleButton, TextField, Paper, Alert, CircularProgress,
} from '@mui/material';
import { PersonOutline as PersonOutlineIcon } from '../ui/iconos';
import Swal from 'sweetalert2';

import { guardarEncuesta } from '../../services/encuestas';
import {
  elegirValor, valorElegido, cambiarComentario, comentarioDe, faltantes, armarEnvios,
} from '../../utils/encuestas';
import {
  DIALOG_PAPER_SX, DIALOG_TITLE_SX, DIALOG_CONTENT_SX, DIALOG_ACTIONS_SX, PAGE_OVERLINE_SX, CARD_SX,
} from '../../styles/estilosTabla';

const COLOR_POR_VALOR = { 1: 'var(--red-700)', 2: 'var(--orange-600)', 3: 'var(--yellow-600)', 4: 'var(--green-600)', 5: 'var(--green-700)' };

const OpcionesPregunta = ({ opciones, valor, onElegir }) => (
  <ToggleButtonGroup
    exclusive
    size="small"
    value={valor}
    onChange={(e, nuevo) => { if (nuevo !== null) onElegir(nuevo); }}
    sx={{ flexWrap: 'wrap', gap: 0.75, '& .MuiToggleButtonGroup-grouped': { border: '1px solid var(--line) !important', borderRadius: '8px !important', m: 0 } }}
  >
    {opciones.map(o => (
      <ToggleButton
        key={o.id}
        value={o.id}
        sx={{
          textTransform: 'none', fontWeight: 600, px: 1.5, color: 'var(--fg-muted)', bgcolor: 'var(--surface)',
          '&.Mui-selected, &.Mui-selected:hover': { bgcolor: COLOR_POR_VALOR[o.valor] ?? 'var(--accion)', color: '#fff' },
        }}
      >
        {o.etiqueta}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);

const EncuestaDialog = ({ open, encuestas = [], contextoId, titulo, textoConfirmar = 'Guardar', onCancel, onGuardado }) => {
  const [estado, setEstado] = useState({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => { if (open) setEstado({}); }, [open]);

  const porContestar = faltantes(encuestas, estado);

  const guardar = async () => {
    setGuardando(true);
    try {
      for (const encuesta of encuestas) {
        try {
          await guardarEncuesta(encuesta.id, contextoId, armarEnvios(encuesta, estado));
        } catch (err) {
          if (err.codigo !== 409) throw err;
        }
      }
      onGuardado();
    } catch (err) {
      Swal.fire('No se guardó la encuesta', err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={open} onClose={guardando ? undefined : onCancel} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography sx={PAGE_OVERLINE_SX}>Calificación del operador</Typography>
        <Typography variant="h6" fontWeight={650} color="var(--fg)">{titulo}</Typography>
      </DialogTitle>

      <DialogContent sx={DIALOG_CONTENT_SX}>
        <Stack spacing={3} sx={{ pt: 1 }}>
          {encuestas.map(encuesta => encuesta.sujetos.map(sujeto => (
            <Paper key={`${encuesta.id}:${sujeto.id}`} elevation={0} sx={{ ...CARD_SX, bgcolor: 'var(--surface)' }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <PersonOutlineIcon sx={{ color: 'var(--fg-subtle)' }} />
                <Box>
                  <Typography fontWeight={600} color="var(--fg)">{sujeto.nombre}</Typography>
                  <Typography variant="caption" color="var(--fg-subtle)">{encuesta.nombre}</Typography>
                </Box>
              </Stack>

              <Stack spacing={2.25}>
                {encuesta.preguntas.map(pregunta => (
                  <Box key={pregunta.id}>
                    <Typography variant="caption" fontWeight={600} color="var(--fg-subtle)">
                      {pregunta.categoria}
                    </Typography>
                    <Typography variant="body2" color="var(--fg)" sx={{ mb: 1 }}>{pregunta.texto}</Typography>
                    <OpcionesPregunta
                      opciones={encuesta.opciones}
                      valor={valorElegido(estado, encuesta.id, sujeto.id, pregunta.id)}
                      onElegir={(opcionId) => setEstado(e => elegirValor(e, encuesta.id, sujeto.id, pregunta.id, opcionId))}
                    />
                  </Box>
                ))}
                <TextField
                  label="Comentario (opcional)"
                  size="small"
                  multiline
                  minRows={2}
                  inputProps={{ maxLength: 2000 }}
                  value={comentarioDe(estado, encuesta.id, sujeto.id)}
                  onChange={(e) => { const texto = e.target.value; setEstado(s => cambiarComentario(s, encuesta.id, sujeto.id, texto)); }}
                />
              </Stack>
            </Paper>
          )))}
          {encuestas.some(e => e.sujetos.length > 1) && (
            <Alert severity="info">Este viaje lleva dos operadores: se califica a cada uno.</Alert>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Typography variant="body2" color="var(--fg-subtle)" sx={{ mr: 'auto' }}>
          {porContestar > 0 ? `Faltan ${porContestar} respuesta(s)` : 'Listo para guardar'}
        </Typography>
        <Button onClick={onCancel} disabled={guardando} color="inherit">Cancelar</Button>
        <Button
          variant="contained"
          disableElevation
          onClick={guardar}
          disabled={porContestar > 0 || guardando}
          startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : null}
          sx={{ bgcolor: 'var(--accion)', '&:hover': { bgcolor: 'var(--accion-hover)' }, fontWeight: 600, textTransform: 'none' }}
        >
          {textoConfirmar}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EncuestaDialog;
