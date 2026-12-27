import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogContent, DialogTitle, Grid, IconButton,
  InputAdornment, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TablePagination, TableRow, TextField, Typography,
} from '@/components/ui/piezas';
import { FilasCargando, LineasCargando } from '@/components/ui/cargando';
import { Close as CloseIcon, Search as SearchIcon } from '../components/ui/iconos';
import BotonActualizar from '../components/BotonActualizar';
import { useAuthStore } from '../store/useAuthStore';
import { detalleBitacora, filtrosBitacora, listarBitacora } from '../services/bitacora';
import { accionDeFila, hoyLocal, horaLocal, leerDatos, moduloDe, rangoEnUtc, restarDias, textoDeApp } from '../utils/bitacora';
import { describirCambio, etiquetaCampo } from '../utils/historial';
import { RESULTADO, SIGNIFICADO, explicarResultado, resultadoDe, textoDeDato } from '../utils/resultadoBitacora';
import {
  PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, CARD_SX, SECTION_LABEL_SX, HEADER_ROW_SX, HEADER_CELL_SX,
  TABLE_CONTAINER_SX, PAGINATION_BOX_SX, PAGINATION_SX, CHIP_SX, CHIP_OK_SX, CHIP_DANGER_SX, CELL_STRONG_SX,
  CELL_SX, CELL_MUTED_SX, DIALOG_PAPER_SX,
} from '../styles/estilosTabla';
import { avisarFallo } from '../utils/avisarFallo';
import { mensajeDeError } from '../utils/errores';

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: 'var(--surface-2)', color: 'var(--fg-muted)', border: '1px solid var(--line)' };

const CHIPS = {
  [RESULTADO.CORRECTO]: { label: 'Correcto', sx: CHIP_OK_SX },
  [RESULTADO.ERROR]: { label: 'Error', sx: CHIP_DANGER_SX },
  [RESULTADO.SIN_PROBLEMA]: { label: 'Sin problema', sx: CHIP_NEUTRO_SX },
  [RESULTADO.SIN_DATO]: { label: 'Sin confirmar', sx: CHIP_NEUTRO_SX },
};

const nombreDeUsuario = (fila) => fila.usuario_nombre || fila.usuario_cuenta || (fila.usuario_id ? `Usuario ${fila.usuario_id}` : '');

const Resultado = ({ valor }) => <Chip size="small" label={CHIPS[valor].label} sx={CHIPS[valor].sx} />;

const Dato = ({ etiqueta, children }) => (
  <Box sx={{ mb: 1.5 }}>
    <Typography variant="caption" sx={{ ...SECTION_LABEL_SX, display: 'block' }}>{etiqueta}</Typography>
    <Typography variant="body2" sx={CELL_STRONG_SX}>{children || '—'}</Typography>
  </Box>
);

const Detalle = ({ id, onCerrar }) => {
  const [estado, setEstado] = useState({ cargando: true, error: null, fila: null, cambios: [] });

  useEffect(() => {
    if (!id) return undefined;
    let vigente = true;
    setEstado({ cargando: true, error: null, fila: null, cambios: [] });
    detalleBitacora(id)
      .then(({ fila, cambios }) => vigente && setEstado({ cargando: false, error: null, fila, cambios }))
      .catch((err) => vigente && setEstado({ cargando: false, error: mensajeDeError(err), fila: null, cambios: [] }));
    return () => {
      vigente = false;
    };
  }, [id]);

  const { cargando, error, fila, cambios } = estado;
  const datos = fila ? leerDatos(fila.datos) : [];
  const explicacion = fila ? explicarResultado(fila) : null;

  return (
    <Dialog open={Boolean(id)} onClose={onCerrar} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line)' }}>
        <Typography variant="h6" fontWeight={650} color="var(--fg)">
          {fila ? accionDeFila(fila) : 'Detalle'}
        </Typography>
        <IconButton aria-label="Cerrar" size="small" onClick={onCerrar}><CloseIcon fontSize="small" /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ bgcolor: 'var(--surface-2)', p: 3 }}>
        {cargando && <LineasCargando filas={6} />}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        {fila && (
          <Stack spacing={3} sx={{ mt: 2 }}>
            {explicacion && (
              <Alert severity={resultadoDe(fila) === RESULTADO.ERROR ? 'error' : 'info'}>
                <Typography variant="body2" fontWeight={600}>{explicacion.motivo}</Typography>
                <Typography variant="body2">{explicacion.consejo}</Typography>
                {fila.mensaje && fila.mensaje !== explicacion.motivo && (
                  <Typography variant="caption" sx={{ display: 'block', mt: 1, wordBreak: 'break-word' }}>
                    Mensaje del servidor: {fila.mensaje}
                  </Typography>
                )}
              </Alert>
            )}
            <Paper elevation={0} sx={CARD_SX}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Dato etiqueta="Cuándo (hora de Monterrey)">{horaLocal(fila.fecha_utc)}</Dato>
                  <Dato etiqueta="Quién">{nombreDeUsuario(fila) || 'Usuario no registrado'}</Dato>
                  <Dato etiqueta="Desde">{textoDeApp(fila, 'App sin identificar')}{fila.ip ? ` · ${fila.ip}` : ''}</Dato>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Dato etiqueta="Módulo">{moduloDe(fila.archivo)}</Dato>
                  <Dato etiqueta="Nombre técnico">{`${fila.archivo} · ${fila.op}`}</Dato>
                  <Dato etiqueta="Resultado"><Resultado valor={resultadoDe(fila)} /></Dato>
                </Grid>
              </Grid>
            </Paper>

            <Box>
              <Typography variant="overline" sx={SECTION_LABEL_SX}>Datos que se enviaron</Typography>
              {datos.length === 0 ? (
                <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 1 }}>No se enviaron datos.</Typography>
              ) : (
                <TableContainer component={Paper} elevation={0} sx={{ ...TABLE_CONTAINER_SX, mt: 1 }}>
                  <Table size="small">
                    <TableBody>
                      {datos.map(([clave, valor]) => (
                        <TableRow key={clave}>
                          <TableCell sx={{ ...CELL_MUTED_SX, width: 200, fontWeight: 600, verticalAlign: 'top' }}>{etiquetaCampo(clave)}</TableCell>
                          <TableCell sx={{ ...CELL_SX, wordBreak: 'break-word', fontFamily: 'ui-monospace, monospace', fontSize: '0.8rem' }}>{textoDeDato(clave, valor)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>

            <Box>
              <Typography variant="overline" sx={SECTION_LABEL_SX}>Qué cambió</Typography>
              {cambios.length === 0 ? (
                <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 1 }}>
                  No hay cambios registrados de esta acción.
                </Typography>
              ) : (
                <Stack spacing={1} sx={{ mt: 1 }}>
                  {cambios.map((c) => describirCambio(c)).map((cambio) => (
                    <Paper key={cambio.id} elevation={0} sx={CARD_SX}>
                      <Typography variant="body2" sx={CELL_STRONG_SX}>{cambio.titulo}</Typography>
                      {cambio.campos.map((c) => (
                        <Typography key={c.campo} variant="body2" sx={{ ...CELL_MUTED_SX, wordBreak: 'break-word' }}>
                          {c.etiqueta}: {c.antes} → {c.despues}
                        </Typography>
                      ))}
                      {cambio.datos.map((d) => (
                        <Typography key={d.campo} variant="body2" sx={{ ...CELL_MUTED_SX, wordBreak: 'break-word' }}>
                          {d.etiqueta}: {d.valor}
                        </Typography>
                      ))}
                    </Paper>
                  ))}
                </Stack>
              )}
            </Box>

            <Typography variant="caption" color="var(--fg-subtle)">Petición {fila.peticion}</Typography>
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
};

const Bitacora = () => {
  const permisos = useAuthStore((estado) => estado.userPermissions);
  const puedeVer = permisos?.bitacora_ver === true;

  const hoy = hoyLocal();
  const [filtros, setFiltros] = useState({ desde: restarDias(hoy, 6), hasta: hoy, usuario: '', archivo: '', resultado: '', texto: '' });
  const [texto, setTexto] = useState('');
  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(25);
  const [datos, setDatos] = useState({ total: 0, filas: [] });
  const [opciones, setOpciones] = useState({ usuarios: [], archivos: [] });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [abierto, setAbierto] = useState(null);
  const [ayuda, setAyuda] = useState(false);
  const ultima = useRef(0);

  const cambiar = (campo, valor) => {
    setFiltros((previos) => ({ ...previos, [campo]: valor }));
    setPagina(0);
  };

  useEffect(() => {
    const espera = setTimeout(() => cambiar('texto', texto.trim()), 400);
    return () => clearTimeout(espera);
  }, [texto]);

  const cargar = async () => {
    const numero = ++ultima.current;
    setCargando(true);
    setError(null);
    try {
      const resultado = await listarBitacora({
        pagina,
        porPagina,
        ...rangoEnUtc(filtros),
        usuario: filtros.usuario,
        archivo: filtros.archivo,
        resultado: filtros.resultado,
        texto: filtros.texto,
      });
      if (numero === ultima.current) setDatos(resultado);
    } catch (err) {
      if (numero === ultima.current) setError(mensajeDeError(err));
    } finally {
      if (numero === ultima.current) setCargando(false);
    }
  };

  useEffect(() => {
    if (!puedeVer) return;
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puedeVer, filtros, pagina, porPagina]);

  useEffect(() => {
    if (!puedeVer) return;
    filtrosBitacora().then(setOpciones).catch((err) => avisarFallo('No se pudieron cargar las opciones de los filtros', err));
  }, [puedeVer]);

  const modulos = useMemo(
    () => opciones.archivos.map((archivo) => ({ archivo, nombre: moduloDe(archivo) })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [opciones.archivos]
  );

  if (!puedeVer) {
    return (
      <Box sx={PAGE_SHELL_SX}>
        <Alert severity="info">No tienes permiso para ver la bitácora. Solicita a un administrador el permiso «Ver bitácora».</Alert>
      </Box>
    );
  }

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Configuración · Auditoría</Typography>
          <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>Bitácora</Typography>
          <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
            Las horas corresponden a la zona horaria de Monterrey.
          </Typography>
        </Box>
        <BotonActualizar onActualizar={cargar} />
      </Stack>

      <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth size="small" type="date" label="Desde" value={filtros.desde}
              onChange={(e) => cambiar('desde', e.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: filtros.hasta || undefined } }} sx={{ bgcolor: 'var(--surface)' }} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth size="small" type="date" label="Hasta" value={filtros.hasta}
              onChange={(e) => cambiar('hasta', e.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: filtros.desde || undefined } }} sx={{ bgcolor: 'var(--surface)' }} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth select size="small" label="Usuario" value={filtros.usuario}
              onChange={(e) => cambiar('usuario', e.target.value)} sx={{ bgcolor: 'var(--surface)' }}>
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="sin">Sin usuario</MenuItem>
              {opciones.usuarios.map((u) => (
                <MenuItem key={u.id} value={String(u.id)}>{u.name || u.user}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth select size="small" label="Módulo" value={filtros.archivo}
              onChange={(e) => cambiar('archivo', e.target.value)} sx={{ bgcolor: 'var(--surface)' }}>
              <MenuItem value="">Todos</MenuItem>
              {modulos.map((m) => (
                <MenuItem key={m.archivo} value={m.archivo}>{m.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth select size="small" label="Resultado" value={filtros.resultado}
              onChange={(e) => cambiar('resultado', e.target.value)} sx={{ bgcolor: 'var(--surface)' }}>
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="exito">Correctos</MenuItem>
              <MenuItem value="error">Con error</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField fullWidth size="small" label="Buscar" placeholder="Buscar en datos…" value={texto}
              onChange={(e) => setTexto(e.target.value)} sx={{ bgcolor: 'var(--surface)' }}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'var(--fg-subtle)' }} /></InputAdornment> } }} />
          </Grid>
        </Grid>
        <Button size="small" onClick={() => setAyuda((v) => !v)} aria-expanded={ayuda} sx={{ mt: 1.5 }}>
          ¿Qué significa cada resultado?
        </Button>
        {ayuda && (
          <Stack spacing={1} sx={{ mt: 1 }}>
            {SIGNIFICADO.map(({ valor, texto: significado }) => (
              <Box key={valor} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                <Box sx={{ width: 110, flexShrink: 0 }}><Resultado valor={valor} /></Box>
                <Typography variant="body2" sx={CELL_SX}>{significado}</Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={cargar}>Reintentar</Button>}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper} elevation={0} sx={{ ...TABLE_CONTAINER_SX, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Usuario</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Acción</TableCell>
              <TableCell sx={HEADER_CELL_SX}>App</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Resultado</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {cargando && datos.filas.length === 0 ? (
              <FilasCargando columnas={5} />
            ) : datos.filas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                  <Typography color="var(--fg-subtle)" variant="body2">{error ? 'Sin datos por mostrar.' : 'No hay registros con estos filtros.'}</Typography>
                </TableCell>
              </TableRow>
            ) : (
              datos.filas.map((fila) => (
                <TableRow key={fila.id} hover onClick={() => setAbierto(fila.id)} sx={{ cursor: 'pointer', opacity: cargando ? 0.6 : 1 }}>
                  <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: 'nowrap', fontVariantNumeric: 'lining-nums' }}>{horaLocal(fila.fecha_utc)}</TableCell>
                  <TableCell sx={nombreDeUsuario(fila) ? CELL_STRONG_SX : { color: 'var(--fg-subtle)' }}>{nombreDeUsuario(fila) || 'Sin usuario'}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={CELL_SX}>{accionDeFila(fila)}</Typography>
                    <Typography variant="caption" color="var(--fg-subtle)">{moduloDe(fila.archivo)}</Typography>
                    {resultadoDe(fila) === RESULTADO.ERROR && (
                      <Typography variant="caption" sx={{ display: 'block', color: 'var(--red-700)' }}>
                        {explicarResultado(fila).motivo}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: 'nowrap' }}>{textoDeApp(fila)}</TableCell>
                  <TableCell><Resultado valor={resultadoDe(fila)} /></TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={PAGINATION_BOX_SX}>
        <TablePagination
          rowsPerPageOptions={[25, 50, 100]}
          component="div"
          count={datos.total}
          rowsPerPage={porPagina}
          page={pagina}
          onPageChange={(_e, nueva) => setPagina(nueva)}
          onRowsPerPageChange={(e) => { setPorPagina(parseInt(e.target.value, 10)); setPagina(0); }}
          labelRowsPerPage="Filas por página:"
          sx={PAGINATION_SX}
        />
      </Box>

      <Detalle id={abierto} onCerrar={() => setAbierto(null)} />
    </Box>
  );
};

export default Bitacora;
