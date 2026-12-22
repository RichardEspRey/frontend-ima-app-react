import { useEffect, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Stack, Box,
  ToggleButtonGroup, ToggleButton, TextField, Paper, Alert, CircularProgress,
} from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import Swal from 'sweetalert2';

import { guardarEncuesta } from '../../services/encuestas';
import {
  elegirValor, valorElegido, cambiarComentario, comentarioDe, faltantes, armarEnvios,
} from '../../utils/encuestas';
import {
  DIALOG_PAPER_SX, DIALOG_TITLE_SX, DIALOG_CONTENT_SX, DIALOG_ACTIONS_SX, PAGE_OVERLINE_SX, CARD_SX,
} from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';

const COLOR_POR_VALOR = { 1: '#b91c1c', 2: '#ea580c', 3: '#ca8a04', 4: '#16a34a', 5: '#15803d' };

const OpcionesPregunta = ({ opciones, valor, onElegir }) => (
  <ToggleButtonGroup
    exclusive
    size="small"
    value={valor}
    onChange={(e, nuevo) => { if (nuevo !== null) onElegir(nuevo); }}
    sx={{ flexWrap: 'wrap', gap: 0.75, '& .MuiToggleButtonGroup-grouped': { border: '1px solid #e2e8f0 !important', borderRadius: '8px !important', m: 0 } }}
  >
    {opciones.map(o => (
      <ToggleButton
        key={o.id}
        value={o.id}
        sx={{
          textTransform: 'none', fontWeight: 600, px: 1.5, color: '#475569', bgcolor: '#fff',
          '&.Mui-selected, &.Mui-selected:hover': { bgcolor: COLOR_POR_VALOR[o.valor] ?? '#0f172a', color: '#fff' },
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
      Swal.fire('No se guardó la encuesta', mensajeDeError(err), 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={open} onClose={guardando ? undefined : onCancel} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography sx={PAGE_OVERLINE_SX}>Calificación del operador</Typography>
        <Typography variant="h6" fontWeight={800} color="#0f172a">{titulo}</Typography>
      </DialogTitle>

      <DialogContent sx={DIALOG_CONTENT_SX}>
        <Stack spacing={3} sx={{ pt: 1 }}>
          {encuestas.map(encuesta => encuesta.sujetos.map(sujeto => (
            <Paper key={`${encuesta.id}:${sujeto.id}`} elevation={0} sx={{ ...CARD_SX, bgcolor: '#fff' }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <PersonOutlineIcon sx={{ color: '#64748b' }} />
                <Box>
                  <Typography fontWeight={700} color="#0f172a">{sujeto.nombre}</Typography>
                  <Typography variant="caption" color="#64748b">{encuesta.nombre}</Typography>
                </Box>
              </Stack>

              <Stack spacing={2.25}>
                {encuesta.preguntas.map(pregunta => (
                  <Box key={pregunta.id}>
                    <Typography variant="caption" fontWeight={700} color="#64748b" sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {pregunta.categoria}
                    </Typography>
                    <Typography variant="body2" color="#0f172a" sx={{ mb: 1 }}>{pregunta.texto}</Typography>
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
        <Typography variant="body2" color="#64748b" sx={{ mr: 'auto' }}>
          {porContestar > 0 ? `Faltan ${porContestar} respuesta(s)` : 'Listo para guardar'}
        </Typography>
        <Button onClick={onCancel} disabled={guardando} color="inherit">Cancelar</Button>
        <Button
          variant="contained"
          disableElevation
          onClick={guardar}
          disabled={porContestar > 0 || guardando}
          startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : null}
          sx={{ bgcolor: '#0f172a', '&:hover': { bgcolor: '#334155' }, fontWeight: 700, textTransform: 'none' }}
        >
          {textoConfirmar}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EncuestaDialog;
