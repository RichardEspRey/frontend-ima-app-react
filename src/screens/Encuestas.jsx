import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box, Typography, Stack, Tabs, Tab, Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
  TablePagination, Button, Chip, Autocomplete, TextField, IconButton, Collapse, CircularProgress, Alert, Tooltip,
} from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import Swal from 'sweetalert2';

import EncuestaDialog from '../components/Encuestas/EncuestaDialog';
import CalificacionChip from '../components/Encuestas/CalificacionChip';
import DialogoCalificacion from '../components/Encuestas/DialogoCalificacion';
import {
  obtenerPendientes, obtenerRespondidas, obtenerDetalle, obtenerCalificaciones, obtenerCatalogo,
} from '../services/encuestas';
import { encuestaParaPendiente, fechaUtcLocal, formatoCalificacion, generaPendientes } from '../utils/encuestas';
import {
  PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, TABS_WRAPPER_SX, TAB_SX,
  HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX, PAGINATION_BOX_SX, PAGINATION_SX,
  CELL_STRONG_SX, CELL_SX, CELL_MUTED_SX, CHIP_NEUTRO_SX, CHIP_INFO_SX, CHIP_WARN_SX, GHOST_BTN_SX,
} from '../styles/estilosTabla';
import { mensajeDeError } from '../utils/errores';

const PESTANAS = { PENDIENTES: 0, RESPONDIDAS: 1, CONDUCTORES: 2 };

const ChipEstatus = ({ estatus }) => (
  <Chip size="small" label={estatus || '—'} sx={estatus === 'Completed' ? CHIP_NEUTRO_SX : estatus === 'Almost Over' ? CHIP_INFO_SX : CHIP_WARN_SX} />
);

const Vacio = ({ colSpan, texto }) => (
  <TableRow>
    <TableCell colSpan={colSpan} align="center" sx={{ py: 5, color: '#94a3b8' }}>{texto}</TableCell>
  </TableRow>
);

const Pendientes = ({ catalogo, onRespondida }) => {
  const [filas, setFilas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtroEncuesta, setFiltroEncuesta] = useState(null);
  const [respondiendo, setRespondiendo] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const cargar = useCallback(async () => {
    setCargando(true);
    try { setFilas(await obtenerPendientes()); }
    catch (err) { Swal.fire('Error', mensajeDeError(err), 'error'); setFilas([]); }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const visibles = useMemo(
    () => (filtroEncuesta ? filas.filter(f => f.encuesta_id === filtroEncuesta.id) : filas),
    [filas, filtroEncuesta]
  );

  const encuestaAbierta = respondiendo ? encuestaParaPendiente(catalogo, respondiendo) : null;

  return (
    <>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1.5 }}>
        <Autocomplete
          size="small"
          options={catalogo.filter(generaPendientes)}
          getOptionLabel={(e) => e.nombre}
          value={filtroEncuesta}
          onChange={(e, v) => { setFiltroEncuesta(v); setPage(0); }}
          renderInput={(params) => <TextField {...params} label="Encuesta" />}
          sx={{ width: 240 }}
        />
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={cargar} sx={GHOST_BTN_SX}>Actualizar</Button>
        <Typography variant="body2" color="#64748b">{visibles.length} pendiente(s)</Typography>
      </Stack>

      <TableContainer sx={{ ...TABLE_CONTAINER_SX, bgcolor: '#fff', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Operador</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Encuesta</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Estatus del viaje</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Creado</TableCell>
              <TableCell sx={HEADER_CELL_SX} align="right">Acción</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {cargando ? (
              <Vacio colSpan={6} texto={<CircularProgress size={24} />} />
            ) : visibles.length === 0 ? (
              <Vacio colSpan={6} texto="No hay encuestas pendientes." />
            ) : visibles.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map(f => (
              <TableRow key={`${f.encuesta_id}:${f.contexto_id}:${f.sujeto_id}`} hover>
                <TableCell sx={{ ...CELL_STRONG_SX, whiteSpace: 'nowrap' }}>{f.contexto}</TableCell>
                <TableCell sx={CELL_SX}>{f.sujeto}</TableCell>
                <TableCell sx={CELL_SX}>{f.encuesta}</TableCell>
                <TableCell><ChipEstatus estatus={f.estatus} /></TableCell>
                <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: 'nowrap' }}>{String(f.creado || '').slice(0, 10)}</TableCell>
                <TableCell align="right">
                  {f.puede_responder ? (
                    <Button size="small" variant="contained" disableElevation startIcon={<RateReviewOutlinedIcon />}
                      onClick={() => setRespondiendo(f)}
                      sx={{ bgcolor: '#0f172a', '&:hover': { bgcolor: '#334155' }, textTransform: 'none', fontWeight: 700 }}>
                      Responder
                    </Button>
                  ) : (
                    <Tooltip title="Pídele a alguien con permiso para responder esta encuesta, o que te lo den en el Gestor de accesos.">
                      <Typography variant="caption" color="#94a3b8">Sin permiso para responder</Typography>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Box sx={PAGINATION_BOX_SX}>
        <TablePagination
          component="div" count={visibles.length} page={page} rowsPerPage={rowsPerPage}
          onPageChange={(e, p) => setPage(p)}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
          rowsPerPageOptions={[25, 50, 100]} labelRowsPerPage="Filas por página:" sx={PAGINATION_SX}
        />
      </Box>

      <EncuestaDialog
        open={Boolean(encuestaAbierta)}
        encuestas={encuestaAbierta ? [encuestaAbierta] : []}
        contextoId={respondiendo?.contexto_id}
        titulo={respondiendo ? `${respondiendo.encuesta} · #${respondiendo.contexto}` : ''}
        textoConfirmar="Guardar encuesta"
        onCancel={() => setRespondiendo(null)}
        onGuardado={() => { setRespondiendo(null); cargar(); onRespondida(); }}
      />
    </>
  );
};

const FilaRespondida = ({ fila }) => {
  const [abierta, setAbierta] = useState(false);
  const [valores, setValores] = useState(null);

  const alternar = async () => {
    const abrir = !abierta;
    setAbierta(abrir);
    if (abrir && valores === null) {
      try { setValores(await obtenerDetalle(fila.id)); }
      catch (err) { setValores([]); Swal.fire('Error', mensajeDeError(err), 'error'); }
    }
  };

  return (
    <Fragment>
      <TableRow hover>
        <TableCell padding="checkbox">
          <IconButton size="small" onClick={alternar}>{abierta ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}</IconButton>
        </TableCell>
        <TableCell sx={{ ...CELL_STRONG_SX, whiteSpace: 'nowrap' }}>{fila.contexto ?? `#${fila.contexto_id}`}</TableCell>
        <TableCell sx={CELL_SX}>{fila.sujeto ?? `#${fila.sujeto_id}`}</TableCell>
        <TableCell sx={CELL_SX}>{fila.encuesta}</TableCell>
        <TableCell>
          <Stack direction="row" spacing={1} alignItems="center">
            <CalificacionChip calificacion={fila.calificacion} />
            {fila.completa === false && (
              <Tooltip arrow title={`Falta: ${fila.faltan.join(', ')}. Este viaje no cuenta para la calificación del operador hasta que tenga las dos encuestas.`}>
                <Chip size="small" label="Incompleto" sx={CHIP_WARN_SX} />
              </Tooltip>
            )}
          </Stack>
        </TableCell>
        <TableCell sx={CELL_MUTED_SX}>{fila.respondio || '—'}</TableCell>
        <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: 'nowrap' }}>{fechaUtcLocal(fila.respondida_en)}</TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={7} sx={{ py: 0, borderBottom: abierta ? undefined : 'none' }}>
          <Collapse in={abierta} unmountOnExit>
            <Box sx={{ py: 2, px: 1 }}>
              {valores === null ? <CircularProgress size={20} /> : (
                <Stack spacing={1}>
                  {valores.map(v => (
                    <Stack key={v.pregunta_id} direction="row" spacing={2} alignItems="baseline">
                      <Typography variant="caption" fontWeight={700} color="#64748b" sx={{ minWidth: 140, textTransform: 'uppercase' }}>{v.categoria}</Typography>
                      <Typography variant="body2" color="#334155" sx={{ flex: 1 }}>{v.texto}</Typography>
                      <Typography variant="body2" fontWeight={700} color="#0f172a" sx={{ whiteSpace: 'nowrap' }}>{v.etiqueta} ({v.valor})</Typography>
                      <Typography variant="caption" color="#64748b" sx={{ whiteSpace: 'nowrap', minWidth: 70, textAlign: 'right' }}>{formatoCalificacion(v.obtenidos)} / {formatoCalificacion(v.posibles)} pts</Typography>
                    </Stack>
                  ))}
                  {fila.comentario && (
                    <Typography variant="body2" color="#475569" sx={{ pt: 1, fontStyle: 'italic' }}>«{fila.comentario}»</Typography>
                  )}
                </Stack>
              )}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </Fragment>
  );
};

const Respondidas = ({ catalogo, conductores, version }) => {
  const [filas, setFilas] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [filtroEncuesta, setFiltroEncuesta] = useState(null);
  const [filtroConductor, setFiltroConductor] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    obtenerRespondidas({ pagina: page, porPagina: rowsPerPage, encuestaId: filtroEncuesta?.id, sujetoId: filtroConductor?.sujeto_id })
      .then(r => { if (vigente) { setFilas(r.respuestas); setTotal(r.total); } })
      .catch(err => { if (vigente) { setFilas([]); setTotal(0); Swal.fire('Error', mensajeDeError(err), 'error'); } })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [page, rowsPerPage, filtroEncuesta, filtroConductor, version]);

  return (
    <>
      <Stack direction="row" spacing={2} sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1.5 }}>
        <Autocomplete
          size="small" options={catalogo} getOptionLabel={(e) => e.nombre} value={filtroEncuesta}
          onChange={(e, v) => { setFiltroEncuesta(v); setPage(0); }}
          renderInput={(params) => <TextField {...params} label="Encuesta" />} sx={{ width: 240 }}
        />
        <Autocomplete
          size="small" options={conductores} getOptionLabel={(c) => c.sujeto || `#${c.sujeto_id}`} value={filtroConductor}
          isOptionEqualToValue={(a, b) => a.sujeto_id === b.sujeto_id}
          onChange={(e, v) => { setFiltroConductor(v); setPage(0); }}
          renderInput={(params) => <TextField {...params} label="Operador" />} sx={{ width: 280 }}
        />
      </Stack>

      <TableContainer sx={{ ...TABLE_CONTAINER_SX, bgcolor: '#fff', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX} padding="checkbox" />
              <TableCell sx={HEADER_CELL_SX}>Viaje</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Operador</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Encuesta</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Puntaje de la encuesta</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Respondió</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {cargando ? <Vacio colSpan={7} texto={<CircularProgress size={24} />} />
              : filas.length === 0 ? <Vacio colSpan={7} texto="Todavía no hay encuestas respondidas." />
              : filas.map(f => <FilaRespondida key={f.id} fila={f} />)}
          </TableBody>
        </Table>
      </TableContainer>
      <Box sx={PAGINATION_BOX_SX}>
        <TablePagination
          component="div" count={total} page={page} rowsPerPage={rowsPerPage}
          onPageChange={(e, p) => setPage(p)}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
          rowsPerPageOptions={[25, 50, 100]} labelRowsPerPage="Filas por página:" sx={PAGINATION_SX}
        />
      </Box>
    </>
  );
};

const Conductores = ({ conductores, cargando }) => {
  const [calificando, setCalificando] = useState(null);
  const ejes = useMemo(() => {
    const vistos = new Map();
    conductores.forEach(c => c.ejes.forEach(e => vistos.set(e.categoria_id, e.categoria)));
    return [...vistos].map(([categoria_id, categoria]) => ({ categoria_id, categoria }));
  }, [conductores]);
  const ordenados = useMemo(() => [...conductores].sort((a, b) => (b.calificacion ?? -1) - (a.calificacion ?? -1)), [conductores]);

  return (
    <>
      <TableContainer sx={{ ...TABLE_CONTAINER_SX, bgcolor: '#fff' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Operador</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Calificación</TableCell>
              {ejes.map(e => <TableCell key={e.categoria_id} sx={HEADER_CELL_SX} align="center">{e.categoria} (1–5)</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {cargando ? <Vacio colSpan={2 + ejes.length} texto={<CircularProgress size={24} />} />
              : ordenados.length === 0 ? <Vacio colSpan={2 + ejes.length} texto="Todavía no hay operadores calificados." />
              : ordenados.map(c => (
                <TableRow key={c.sujeto_id} hover sx={{ cursor: 'pointer' }} onClick={() => setCalificando(c)}>
                  <TableCell sx={CELL_STRONG_SX}>{c.sujeto || `#${c.sujeto_id}`}</TableCell>
                  <TableCell><CalificacionChip calificacion={c.calificacion} evaluaciones={c.evaluaciones} onClick={() => setCalificando(c)} /></TableCell>
                  {ejes.map(e => (
                    <TableCell key={e.categoria_id} align="center" sx={{ ...CELL_SX, fontVariantNumeric: 'tabular-nums' }}>
                      {formatoCalificacion(c.ejes.find(x => x.categoria_id === e.categoria_id)?.promedio)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>
      <DialogoCalificacion sujetoId={calificando?.sujeto_id} nombre={calificando?.sujeto} onClose={() => setCalificando(null)} />
    </>
  );
};

const Encuestas = () => {
  const [pestana, setPestana] = useState(PESTANAS.PENDIENTES);
  const [catalogo, setCatalogo] = useState([]);
  const [conductores, setConductores] = useState([]);
  const [cargandoConductores, setCargandoConductores] = useState(true);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);

  const cargarConductores = useCallback(async () => {
    setCargandoConductores(true);
    try { setConductores(await obtenerCalificaciones('conductor')); }
    catch { setConductores([]); }
    finally { setCargandoConductores(false); }
  }, []);

  useEffect(() => {
    obtenerCatalogo().then(setCatalogo).catch(err => setError(mensajeDeError(err)));
    cargarConductores();
  }, [cargarConductores]);

  const alResponder = () => { setVersion(v => v + 1); cargarConductores(); };

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Viajes · Encuestas</Typography>
        <Typography variant="h4" fontWeight={800} color="#0f172a" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>Encuestas</Typography>
        <Typography variant="body2" color="#64748b">Calificación de los operadores antes y después de cada viaje.</Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={TABS_WRAPPER_SX}>
        <Tabs value={pestana} onChange={(e, v) => setPestana(v)} TabIndicatorProps={{ sx: { display: 'none' } }} sx={{ minHeight: 36 }}>
          <Tab label="Pendientes" sx={TAB_SX} />
          <Tab label="Respondidas" sx={TAB_SX} />
          <Tab label="Por operador" sx={TAB_SX} />
        </Tabs>
      </Box>

      {pestana === PESTANAS.PENDIENTES && <Pendientes catalogo={catalogo} onRespondida={alResponder} />}
      {pestana === PESTANAS.RESPONDIDAS && <Respondidas catalogo={catalogo} conductores={conductores} version={version} />}
      {pestana === PESTANAS.CONDUCTORES && <Conductores conductores={conductores} cargando={cargandoConductores} />}
    </Box>
  );
};

export default Encuestas;
