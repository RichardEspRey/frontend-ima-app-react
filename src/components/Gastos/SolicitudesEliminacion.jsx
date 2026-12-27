import { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Tooltip, Typography,
} from '@/components/ui/piezas';
import { FilasCargando } from '@/components/ui/cargando';
import { CheckCircleOutline as CheckCircleOutlineIcon, DoNotDisturbOnOutlined as DoNotDisturbOnOutlinedIcon } from '../ui/iconos';
import { toast } from 'react-toastify';
import { aprobarSolicitud, listarSolicitudes, resolverSolicitud } from '../../services/solicitudesGastos';
import { LARGO_MAXIMO_MOTIVO } from '../../utils/solicitudesGastos';
import { fechaUtcALocal } from '../../utils/avisos';
import {
  CELL_MUTED_SX, CELL_STRONG_SX, CELL_SX, CHIP_DANGER_SX, CHIP_NEUTRO_SX, CHIP_OK_SX, CHIP_WARN_SX,
  DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX,
  HEADER_CELL_SX, HEADER_ROW_SX, TABLE_CONTAINER_SX, TABS_WRAPPER_SX, TAB_SX,
} from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';
import { palomear } from '@/components/ui/animar';
import { Estado } from '@/components/ui/estado';

const ESTADO = {
  pendiente: { texto: 'Pendiente', forma: 'espera', tono: 'ambar' },
  aprobada: { texto: 'Aprobada · eliminado', forma: 'listo' },
  rechazada: { texto: 'Rechazada', forma: 'cancelado', tono: 'gris' },
};

const PESTANAS = [
  { id: 'pendiente', etiqueta: 'Pendientes', vacio: 'No hay solicitudes pendientes.' },
  { id: 'resueltas', etiqueta: 'Resueltas · 30 días', vacio: 'No hay solicitudes resueltas en los últimos 30 días.' },
];

const BTN_PELIGRO_SX = {
  fontWeight: 600, borderRadius: 2, textTransform: 'none', boxShadow: 'none', px: 2, py: 0.75, whiteSpace: 'nowrap',
  bgcolor: '#b91c1c', '&:hover': { bgcolor: '#991b1b', boxShadow: 'none' },
};

const horaCorta = (utc) => fechaUtcALocal(utc).slice(0, 16);

const montoDe = (gasto) => {
  if (gasto?.monto === null || gasto?.monto === undefined) return '—';
  const valor = Number(gasto.monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${valor} ${gasto.moneda === 'MXN' ? 'MXN' : 'USD'}`;
};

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
      await palomear();
      toast.success(aprobar ? `Gasto #${solicitud.id_gasto} eliminado.` : 'Solicitud rechazada.');
      onClose();
    } catch (err) {
      toast.error(mensajeDeError(err));
    } finally {
      onHecho();
      setGuardando(false);
    }
  };

  return (
    <Dialog open={Boolean(solicitud)} onClose={guardando ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="h6" fontWeight={650} color="var(--fg)">
          {aprobar ? `¿Eliminar el gasto #${solicitud?.id_gasto}?` : `¿Rechazar la solicitud del gasto #${solicitud?.id_gasto}?`}
        </Typography>
        <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
          {aprobar
            ? 'El gasto dejará de aparecer en la lista y se revertirá el stock que haya sumado al inventario.'
            : 'El gasto se conserva. El solicitante recibirá un aviso con tu nota.'}
        </Typography>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        {solicitud && (
          <Box sx={{ mb: 2, p: 1.5, borderRadius: 2, bgcolor: 'var(--surface-2)' }}>
            <Typography variant="body2" color="var(--fg)" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{solicitud.motivo}</Typography>
            <Typography variant="caption" color="var(--fg-subtle)">{solicitud.solicitante || 'Sin nombre'} · {horaCorta(solicitud.solicitado_en)}</Typography>
          </Box>
        )}
        <TextField
          id="nota-revision"
          label={aprobar ? 'Nota (opcional)' : 'Motivo del rechazo (opcional)'}
          value={nota}
          onChange={(e) => setNota(e.target.value.slice(0, LARGO_MAXIMO_MOTIVO))}
          multiline
          minRows={2}
          fullWidth
          sx={{ bgcolor: 'var(--surface)' }}
        />
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onClose} disabled={guardando} sx={GHOST_BTN_SX}>Cancelar</Button>
        <Button
          variant="contained"
          onClick={confirmar}
          loading={guardando}
          sx={aprobar ? { ...BTN_PELIGRO_SX, py: 1.1, px: 3 } : { ...BTN_PELIGRO_SX, py: 1.1, px: 3, bgcolor: 'var(--accion)', '&:hover': { bgcolor: 'var(--accion-hover)' } }}
        >
          {aprobar ? 'Eliminar' : 'Rechazar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const SolicitudesEliminacion = ({ usuarioId, onCambio }) => {
  const [pestana, setPestana] = useState('pendiente');
  const [listas, setListas] = useState({ pendiente: null, resueltas: null });
  const [error, setError] = useState('');
  const [decidiendo, setDecidiendo] = useState({ solicitud: null, decision: null });

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [pendiente, resueltas] = await Promise.all([listarSolicitudes('pendiente'), listarSolicitudes('resueltas')]);
      setListas({ pendiente, resueltas });
    } catch (err) {
      setError(mensajeDeError(err));
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const alTerminar = () => { cargar(); onCambio?.(); };
  const lista = listas[pestana];
  const esPendiente = pestana === 'pendiente';
  const columnas = 7;

  const paginas = usePaginacion(lista, { reiniciarCon: pestana });
  return (
    <Box>
      <Box sx={TABS_WRAPPER_SX}>
        <Tabs
          value={pestana}
          onChange={(_e, valor) => setPestana(valor)}
          TabIndicatorProps={{ sx: { display: 'none' } }}
          sx={{ minHeight: 0, '& .ImaTabs-flexContainer': { gap: 0.5 } }}
        >
          {PESTANAS.map((p) => (
            <Tab
              key={p.id}
              value={p.id}
              disableRipple
              sx={TAB_SX}
              label={listas[p.id] === null ? p.etiqueta : `${p.etiqueta} · ${listas[p.id].length}`}
            />
          ))}
        </Tabs>
      </Box>

      {error && <CargaFallida que="las solicitudes" hayDatos={lista !== null} onReintentar={cargar} />}

      <TableContainer fijarUltima component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Gasto #</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Proveedor / descripción</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Monto</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, minWidth: 240 }}>Motivo</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Solicitó</TableCell>
              <TableCell sx={HEADER_CELL_SX}>{esPendiente ? 'Estatus' : 'Resolución'}</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>{esPendiente ? 'Acciones' : 'Revisó'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lista === null && !error ? (
              <FilasCargando columnas={columnas} />
            ) : !lista?.length ? (
              <TableRow>
                <TableCell colSpan={columnas} align="center" sx={{ py: 6 }}>
                  <Typography color="var(--fg-subtle)" variant="body2">{lista === null ? 'Sin datos por mostrar.' : PESTANAS.find((p) => p.id === pestana).vacio}</Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginas.visibles.map((s) => {
                const estado = ESTADO[s.estado] || ESTADO.pendiente;
                return (
                  <TableRow key={s.id} hover sx={{ verticalAlign: 'top' }}>
                    <TableCell>
                      <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: 'nowrap' }}>#{s.id_gasto}</Typography>
                      <Typography variant="caption" sx={CELL_MUTED_SX}>{s.gasto?.fecha || '—'}</Typography>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 220 }}>
                      <Typography variant="body2" sx={CELL_SX} noWrap title={s.gasto?.proveedor || s.gasto?.descripcion || ''}>
                        {s.gasto?.proveedor || s.gasto?.descripcion || '—'}
                      </Typography>
                      {esPendiente && s.gasto?.eliminado && (
                        <Estado forma="alerta" className="mt-1 text-xs">Ya no está en la lista</Estado>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: 'nowrap' }}>{montoDe(s.gasto)}</Typography>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 360 }}>
                      <Typography variant="body2" sx={{ ...CELL_SX, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{s.motivo}</Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="body2" sx={CELL_SX}>{s.solicitante || '—'}</Typography>
                      <Typography variant="caption" sx={CELL_MUTED_SX}>{horaCorta(s.solicitado_en)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Estado forma={estado.forma} tono={estado.tono}>{estado.texto}</Estado>
                      {!esPendiente && s.nota_revision && (
                        <Tooltip title={s.nota_revision}>
                          <Typography variant="caption" sx={{ ...CELL_MUTED_SX, display: 'block', mt: 0.5, maxWidth: 200 }} noWrap>
                            «{s.nota_revision}»
                          </Typography>
                        </Tooltip>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      {esPendiente ? (
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<DoNotDisturbOnOutlinedIcon />}
                            onClick={() => setDecidiendo({ solicitud: s, decision: 'rechazar' })}
                            sx={{ ...GHOST_BTN_SX, px: 1.5, py: 0.6, whiteSpace: 'nowrap' }}
                          >
                            Rechazar
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<CheckCircleOutlineIcon />}
                            onClick={() => setDecidiendo({ solicitud: s, decision: 'aprobar' })}
                            sx={BTN_PELIGRO_SX}
                          >
                            {s.gasto?.eliminado ? 'Marcar aprobada' : 'Aprobar y eliminar'}
                          </Button>
                        </Stack>
                      ) : (
                        <Box sx={{ whiteSpace: 'nowrap', textAlign: 'left' }}>
                          <Typography variant="body2" sx={CELL_SX}>{s.revisor || '—'}</Typography>
                          <Typography variant="caption" sx={CELL_MUTED_SX}>{horaCorta(s.revisado_en)}</Typography>
                        </Box>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Paginacion {...paginas.props} />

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
