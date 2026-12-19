import { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DoNotDisturbOnOutlinedIcon from '@mui/icons-material/DoNotDisturbOnOutlined';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import { toast } from 'react-toastify';
import { aprobarSolicitud, listarSolicitudes, resolverSolicitud } from '../../services/solicitudesGastos';
import { resumenDeGasto } from '../../utils/solicitudesGastos';
import { fechaUtcALocal } from '../../utils/avisos';

const CHIP_ESTADO = {
  pendiente: { label: 'Pendiente', sx: { bgcolor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' } },
  aprobada: { label: 'Aprobada · eliminado', sx: { bgcolor: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' } },
  rechazada: { label: 'Rechazada', sx: { bgcolor: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' } },
};

const horaCorta = (utc) => fechaUtcALocal(utc).slice(0, 16);

const Decision = ({ solicitud, decision, onClose, onHecho, usuarioId }) => {
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const aprobar = decision === 'aprobar';

  useEffect(() => { setNota(''); }, [solicitud?.id, decision]);

  const confirmar = async () => {
    setGuardando(true);
    try {
      if (aprobar) await aprobarSolicitud(solicitud, usuarioId, nota);
      else await resolverSolicitud(solicitud.id, 'rechazar', nota);
      toast.success(aprobar ? `Gasto #${solicitud.id_gasto} eliminado.` : 'Solicitud rechazada.');
      onHecho();
      onClose();
    } catch (err) {
      toast.error(err.message);
      onHecho();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={Boolean(solicitud)} onClose={guardando ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
        {aprobar ? `¿Eliminar el gasto #${solicitud?.id_gasto}?` : `¿Rechazar la solicitud del gasto #${solicitud?.id_gasto}?`}
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="#64748b" sx={{ mb: 2 }}>
          {aprobar
            ? 'Se elimina igual que con el botón de borrar: se revierte el stock que haya sumado al inventario y deja de aparecer en la lista.'
            : 'El gasto se queda como está. A quien lo pidió le llega un aviso con tu nota.'}
        </Typography>
        <TextField
          id="nota-revision"
          label={aprobar ? 'Nota (opcional)' : 'Por qué se rechaza (opcional)'}
          value={nota}
          onChange={(e) => setNota(e.target.value.slice(0, 500))}
          multiline
          minRows={2}
          fullWidth
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={guardando} sx={{ textTransform: 'none', fontWeight: 600, color: '#475569' }}>Cancelar</Button>
        <Button
          variant="contained"
          onClick={confirmar}
          disabled={guardando}
          sx={{
            textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none',
            bgcolor: aprobar ? '#b91c1c' : '#0f172a', '&:hover': { bgcolor: aprobar ? '#991b1b' : '#1e293b' },
          }}
        >
          {guardando ? 'Guardando…' : aprobar ? 'Sí, eliminar' : 'Rechazar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const Tarjeta = ({ s, onAprobar, onRechazar }) => {
  const estado = CHIP_ESTADO[s.estado] || CHIP_ESTADO.pendiente;
  const pendiente = s.estado === 'pendiente';
  return (
    <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: '1px solid #e2e8f0' }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ md: 'center' }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle1" fontWeight={800} color="#0f172a">Gasto #{s.id_gasto}</Typography>
            <Chip size="small" label={estado.label} sx={{ height: 22, fontWeight: 700, fontSize: '0.7rem', ...estado.sx }} />
            {pendiente && s.gasto?.eliminado && (
              <Chip size="small" label="El gasto ya no está en la lista" sx={{ height: 22, fontWeight: 700, fontSize: '0.7rem', bgcolor: '#fef2f2', color: '#b91c1c' }} />
            )}
          </Stack>
          <Typography variant="body2" color="#475569" sx={{ mt: 0.25 }}>{resumenDeGasto(s.gasto) || 'Sin datos del gasto'}</Typography>
          <Box sx={{ mt: 1.5, pl: 1.5, borderLeft: '3px solid #fde68a' }}>
            <Typography variant="body2" color="#0f172a" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{s.motivo}</Typography>
            <Typography variant="caption" color="#94a3b8">{s.solicitante || 'Sin nombre'} · {horaCorta(s.solicitado_en)}</Typography>
          </Box>
          {!pendiente && (
            <Typography variant="caption" color="#64748b" sx={{ display: 'block', mt: 1 }}>
              {s.estado === 'aprobada' ? 'Aprobó' : 'Rechazó'} {s.revisor || 'alguien'} · {horaCorta(s.revisado_en)}
              {s.nota_revision ? ` · «${s.nota_revision}»` : ''}
            </Typography>
          )}
        </Box>
        {pendiente && (
          <Stack direction="row" spacing={1} flexShrink={0}>
            <Button
              variant="outlined"
              startIcon={<DoNotDisturbOnOutlinedIcon />}
              onClick={() => onRechazar(s)}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, color: '#334155', borderColor: '#cbd5e1' }}
            >
              Rechazar
            </Button>
            <Button
              variant="contained"
              startIcon={<CheckCircleOutlineIcon />}
              onClick={() => onAprobar(s)}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', bgcolor: '#b91c1c', '&:hover': { bgcolor: '#991b1b' } }}
            >
              {s.gasto?.eliminado ? 'Marcar aprobada' : 'Aprobar y eliminar'}
            </Button>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
};

const SolicitudesEliminacion = ({ usuarioId, onCambio }) => {
  const [vista, setVista] = useState('pendiente');
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const [decidiendo, setDecidiendo] = useState({ solicitud: null, decision: null });

  const cargar = useCallback(async () => {
    setError('');
    try {
      setLista(await listarSolicitudes(vista === 'pendiente' ? 'pendiente' : 'resueltas'));
    } catch (err) {
      setError(err.message);
      setLista([]);
    }
  }, [vista]);

  useEffect(() => { setLista(null); cargar(); }, [cargar]);

  const alTerminar = () => { cargar(); onCambio?.(); };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }} flexWrap="wrap" gap={1}>
        <Typography variant="body2" color="#64748b">
          {vista === 'pendiente'
            ? 'Revisa cada solicitud: si procede, apruébala y el gasto se elimina; si no, recházala.'
            : 'Solicitudes resueltas en los últimos 30 días.'}
        </Typography>
        <ToggleButtonGroup size="small" exclusive value={vista} onChange={(_, v) => v && setVista(v)}>
          <ToggleButton value="pendiente" sx={{ textTransform: 'none', fontWeight: 600, px: 2 }}>Pendientes</ToggleButton>
          <ToggleButton value="resueltas" sx={{ textTransform: 'none', fontWeight: 600, px: 2 }}>Resueltas</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {lista === null ? (
        <Stack alignItems="center" sx={{ py: 6 }}><CircularProgress size={26} /></Stack>
      ) : error ? (
        <Typography color="#b91c1c" variant="body2">{error}</Typography>
      ) : lista.length === 0 ? (
        <Paper elevation={0} sx={{ py: 6, textAlign: 'center', border: '1px dashed #e2e8f0', borderRadius: 2, bgcolor: '#fff' }}>
          <InboxOutlinedIcon sx={{ fontSize: 36, color: '#cbd5e1' }} />
          <Typography variant="body2" color="#94a3b8" sx={{ mt: 1 }}>
            {vista === 'pendiente' ? 'No hay solicitudes pendientes.' : 'No hay solicitudes resueltas en los últimos 30 días.'}
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          {lista.map((s) => (
            <Tarjeta
              key={s.id}
              s={s}
              onAprobar={(sol) => setDecidiendo({ solicitud: sol, decision: 'aprobar' })}
              onRechazar={(sol) => setDecidiendo({ solicitud: sol, decision: 'rechazar' })}
            />
          ))}
        </Stack>
      )}

      <Decision
        solicitud={decidiendo.solicitud}
        decision={decidiendo.decision}
        usuarioId={usuarioId}
        onClose={() => setDecidiendo({ solicitud: null, decision: null })}
        onHecho={alTerminar}
      />
    </Box>
  );
};

export default SolicitudesEliminacion;
