import { useEffect, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Stack, Box, Chip, Alert,
  CircularProgress, Table, TableHead, TableBody, TableRow, TableCell, Grid,
} from '@/components/ui/piezas';
import { ArrowBack as ArrowBackIcon } from '../ui/iconos';

import RadarCalificacion from './RadarCalificacion';
import CalificacionChip from './CalificacionChip';
import { obtenerPerfil } from '../../services/encuestas';
import { etiquetaRadar, fechaUtcLocal, formatoCalificacion } from '../../utils/encuestas';
import {
  DIALOG_PAPER_SX, DIALOG_TITLE_SX, DIALOG_CONTENT_SX, DIALOG_ACTIONS_SX, PAGE_OVERLINE_SX, CARD_SX,
  HEADER_ROW_SX, HEADER_CELL_SX, CELL_STRONG_SX, CELL_SX, CELL_MUTED_SX, CHIP_NEUTRO_SX,
} from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';

const ListaEvaluaciones = ({ perfil }) => (
  <Table size="small">
    <TableHead>
      <TableRow sx={HEADER_ROW_SX}>
        <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
        <TableCell sx={HEADER_CELL_SX}>Encuestas</TableCell>
        <TableCell sx={HEADER_CELL_SX} align="right">Puntos</TableCell>
        <TableCell sx={HEADER_CELL_SX} align="right">Calificación</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {perfil.evaluaciones.map(e => (
        <TableRow key={e.contexto_id} hover>
          <TableCell>
            <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: 'nowrap' }}>{e.contexto ?? `#${e.contexto_id}`}</Typography>
            <Typography variant="caption" sx={CELL_MUTED_SX}>{fechaUtcLocal(e.fecha)}</Typography>
          </TableCell>
          <TableCell>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
              {e.encuestas.map(n => <Chip key={n} size="small" label={n} sx={CHIP_NEUTRO_SX} />)}
            </Stack>
          </TableCell>
          <TableCell align="right" sx={{ ...CELL_SX, fontVariantNumeric: 'lining-nums', whiteSpace: 'nowrap' }}>
            {formatoCalificacion(e.obtenidos)} / {formatoCalificacion(e.posibles)}
          </TableCell>
          <TableCell align="right">
            <CalificacionChip calificacion={e.calificacion} base={perfil.base} />
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

const ListaDeEje = ({ eje }) => (
  <Table size="small">
    <TableHead>
      <TableRow sx={HEADER_ROW_SX}>
        <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
        <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
        <TableCell sx={HEADER_CELL_SX}>Desglose</TableCell>
        <TableCell sx={HEADER_CELL_SX} align="right">{eje.categoria} (1 a 5)</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {eje.valores.length === 0 ? (
        <TableRow><TableCell colSpan={4} align="center" sx={{ color: 'var(--fg-subtle)', py: 3 }}>Sin respuestas en esta categoría.</TableCell></TableRow>
      ) : eje.valores.map(v => (
        <TableRow key={v.contexto_id} hover>
          <TableCell sx={{ ...CELL_STRONG_SX, whiteSpace: 'nowrap' }}>{v.contexto ?? `#${v.contexto_id}`}</TableCell>
          <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: 'nowrap' }}>{fechaUtcLocal(v.fecha)}</TableCell>
          <TableCell>
            <Stack spacing={0.25}>
              {(v.desglose ?? []).map(d => (
                <Typography key={d.encuesta} variant="caption" color="var(--fg-muted)" sx={{ whiteSpace: 'nowrap' }}>
                  {d.encuesta}: <b>{d.etiqueta}</b> ({formatoCalificacion(d.valor)})
                </Typography>
              ))}
            </Stack>
          </TableCell>
          <TableCell align="right" sx={{ ...CELL_SX, fontVariantNumeric: 'lining-nums', whiteSpace: 'nowrap' }}>
            <b>{formatoCalificacion(v.promedio)}</b> · {etiquetaRadar(v.promedio)}
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

const ListaIncompletas = ({ incompletas }) => (
  <Box sx={{ ...CARD_SX, bgcolor: 'var(--surface)', p: 0, overflow: 'hidden' }}>
    <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid var(--line)' }}>
      <Typography variant="subtitle2" fontWeight={600} color="var(--fg)">Viajes incompletos</Typography>
      <Typography variant="caption" color="var(--fg-subtle)">Falta una encuesta. No se incluyen en la calificación hasta contar con ambas.</Typography>
    </Box>
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={HEADER_ROW_SX}>
            <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
            <TableCell sx={HEADER_CELL_SX}>Contestada</TableCell>
            <TableCell sx={HEADER_CELL_SX}>Falta</TableCell>
            <TableCell sx={HEADER_CELL_SX} align="right">Puntos</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {incompletas.map(e => (
            <TableRow key={e.contexto_id} hover>
              <TableCell>
                <Typography variant="body2" sx={{ ...CELL_STRONG_SX, whiteSpace: 'nowrap' }}>{e.contexto ?? `#${e.contexto_id}`}</Typography>
                <Typography variant="caption" sx={CELL_MUTED_SX}>{fechaUtcLocal(e.fecha)}</Typography>
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                  {e.encuestas.map(n => <Chip key={n} size="small" label={n} sx={CHIP_NEUTRO_SX} />)}
                </Stack>
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                  {e.faltan.map(n => <Chip key={n} size="small" label={n} variant="outlined" color="warning" />)}
                </Stack>
              </TableCell>
              <TableCell align="right" sx={{ ...CELL_MUTED_SX, fontVariantNumeric: 'lining-nums', whiteSpace: 'nowrap' }}>
                {formatoCalificacion(e.obtenidos)} / {formatoCalificacion(e.posibles)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  </Box>
);

const DialogoCalificacion = ({ sujetoId, nombre, onClose }) => {
  const [perfil, setPerfil] = useState(null);
  const [error, setError] = useState(null);
  const [eje, setEje] = useState(null);

  useEffect(() => {
    if (!sujetoId) return undefined;
    let vigente = true;
    setPerfil(null);
    setError(null);
    setEje(null);
    obtenerPerfil(sujetoId)
      .then(p => { if (vigente) setPerfil(p); })
      .catch(err => { if (vigente) setError(mensajeDeError(err)); });
    return () => { vigente = false; };
  }, [sujetoId]);

  const ejeElegido = perfil?.ejes?.find(e => e.categoria_id === eje) ?? null;
  const incompletas = perfil?.incompletas ?? [];

  return (
    <Dialog open={Boolean(sujetoId)} onClose={onClose} maxWidth="lg" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography sx={PAGE_OVERLINE_SX}>Calificación del operador</Typography>
        <Stack direction="row" alignItems="baseline" spacing={2} flexWrap="wrap">
          <Typography variant="h6" fontWeight={650} color="var(--fg)">{perfil?.sujeto || nombre}</Typography>
          {perfil?.calificacion !== null && perfil?.calificacion !== undefined && (
            <Typography variant="h6" fontWeight={650} color="var(--fg)" sx={{ fontVariantNumeric: 'lining-nums' }}>
              {formatoCalificacion(perfil.calificacion)} <Typography component="span" color="var(--fg-subtle)">/ {perfil.base}</Typography>
            </Typography>
          )}
        </Stack>
        {perfil && (
          <Typography variant="body2" color="var(--fg-subtle)">
            Promedio de sus últimos {perfil.evaluaciones.length} de {perfil.ventana} viajes con las dos encuestas (Antes + Después).
          </Typography>
        )}
      </DialogTitle>

      <DialogContent sx={DIALOG_CONTENT_SX}>
        {error && <Alert severity="error">{error}</Alert>}
        {!perfil && !error && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}
        {perfil && perfil.evaluaciones.length === 0 && (
          <Alert severity="info">
            {incompletas.length > 0 ? 'El operador no tiene viajes con ambas encuestas contestadas.' : 'El operador no tiene encuestas contestadas.'}
          </Alert>
        )}
        {perfil && perfil.evaluaciones.length > 0 && (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Box sx={{ ...CARD_SX, bgcolor: 'var(--surface)' }}>
                <Typography variant="subtitle2" fontWeight={600} color="var(--fg)">Por categoría (1 a 5)</Typography>
                <Typography variant="caption" color="var(--fg-subtle)">Selecciona una categoría para ver su detalle.</Typography>
                <RadarCalificacion ejes={perfil.ejes} seleccionado={eje} onSeleccionar={setEje} />
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <Box sx={{ ...CARD_SX, bgcolor: 'var(--surface)', p: 0, overflow: 'hidden' }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5, borderBottom: '1px solid var(--line)' }}>
                  <Typography variant="subtitle2" fontWeight={600} color="var(--fg)">
                    {ejeElegido ? `${ejeElegido.categoria} · ${formatoCalificacion(ejeElegido.promedio)} (${etiquetaRadar(ejeElegido.promedio)})` : 'Evaluaciones que forman la calificación'}
                  </Typography>
                  {ejeElegido && (
                    <Button size="small" startIcon={<ArrowBackIcon />} onClick={() => setEje(null)} sx={{ textTransform: 'none' }}>
                      Todas
                    </Button>
                  )}
                </Stack>
                <Box sx={{ overflowX: 'auto' }}>
                  {ejeElegido ? <ListaDeEje eje={ejeElegido} /> : <ListaEvaluaciones perfil={perfil} />}
                </Box>
              </Box>
            </Grid>
          </Grid>
        )}
        {incompletas.length > 0 && <Box sx={{ mt: 3 }}><ListaIncompletas incompletas={incompletas} /></Box>}
      </DialogContent>

      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button onClick={onClose} color="inherit">Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
};

export default DialogoCalificacion;
