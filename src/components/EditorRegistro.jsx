import { Box, Button, ButtonBase, Card, CardActionArea, CardMedia, Chip, CircularProgress, Grid, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { PhotoProvider, PhotoView } from 'react-photo-view';
import 'react-photo-view/dist/react-photo-view.css';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SaveIcon from '@mui/icons-material/Save';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import CloseIcon from '@mui/icons-material/Close';
import UndoIcon from '@mui/icons-material/Undo';
import { ACEPTA_EVIDENCIA, MAXIMO_MB_EVIDENCIA } from '../utils/evidencias';
import {
  PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, CARD_SX, SECTION_LABEL_SX, DARK_BTN_SX, GHOST_BTN_SX, CHIP_SX,
} from '../styles/estilosTabla';

const BOTON_BORRAR_SX = {
  ...GHOST_BTN_SX,
  color: '#b91c1c',
  borderColor: '#fecaca',
  '&:hover': { bgcolor: '#fef2f2', borderColor: '#fca5a5' },
};

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0' };

const ES_IMAGEN = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

export const CargandoEditor = () => (
  <Box sx={{ ...PAGE_SHELL_SX, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
    <CircularProgress size={28} />
  </Box>
);

export const EditorShell = ({ seccion, titulo, descripcion, onCancelar, onEliminar, onGuardar, children }) => (
  <Box sx={PAGE_SHELL_SX}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
      <Box>
        <Typography variant="overline" sx={PAGE_OVERLINE_SX}>{seccion}</Typography>
        <Typography variant="h4" fontWeight={800} color="#0f172a" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
          {titulo}
        </Typography>
        {descripcion && (
          <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>{descripcion}</Typography>
        )}
      </Box>
      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={onCancelar} sx={GHOST_BTN_SX}>Cancel</Button>
        <Button variant="outlined" startIcon={<DeleteOutlineIcon />} onClick={onEliminar} sx={BOTON_BORRAR_SX}>Delete</Button>
        <Button variant="contained" startIcon={<SaveIcon />} onClick={onGuardar} sx={DARK_BTN_SX}>Save Changes</Button>
      </Stack>
    </Stack>
    {children}
  </Box>
);

export const TarjetaEditor = ({ titulo, extra, children, sx }) => (
  <Paper elevation={0} sx={{ ...CARD_SX, height: '100%', ...sx }}>
    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
      <Typography variant="overline" sx={SECTION_LABEL_SX}>{titulo}</Typography>
      {extra}
    </Stack>
    {children}
  </Paper>
);

export const ResumenRegistro = ({ datos }) => (
  <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
    <Grid container spacing={2}>
      {datos.map(({ etiqueta, valor, destacado }) => (
        <Grid key={etiqueta} size={{ xs: 6, md: 12 / datos.length }}>
          <Typography variant="caption" sx={{ ...SECTION_LABEL_SX, display: 'block', textTransform: 'uppercase' }}>
            {etiqueta}
          </Typography>
          <Typography
            variant={destacado ? 'h6' : 'body1'}
            fontWeight={destacado ? 800 : 600}
            color={destacado ? '#0f172a' : '#334155'}
            sx={{ mt: 0.25, fontVariantNumeric: 'tabular-nums' }}
          >
            {valor || '—'}
          </Typography>
        </Grid>
      ))}
    </Grid>
  </Paper>
);

export const TicketsGaleria = ({ tickets }) => (
  <TarjetaEditor
    titulo="Tickets y evidencia"
    extra={<Chip size="small" label={`${tickets.length} ${tickets.length === 1 ? 'archivo' : 'archivos'}`} sx={CHIP_NEUTRO_SX} />}
  >
    {tickets.length === 0 ? (
      <Box sx={{ py: 5, textAlign: 'center', border: '1px dashed #e2e8f0', borderRadius: 2, bgcolor: '#f8fafc' }}>
        <DescriptionOutlinedIcon sx={{ color: '#cbd5e1', fontSize: 36 }} />
        <Typography variant="body2" color="#94a3b8" sx={{ mt: 1 }}>Este registro no tiene tickets adjuntos.</Typography>
      </Box>
    ) : (
      <PhotoProvider>
        <Grid container spacing={1.5}>
          {tickets.map((item) => (
            <Grid key={item.id} size={{ xs: 6, sm: 4 }}>
              <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#e2e8f0', overflow: 'hidden', '&:hover': { borderColor: '#cbd5e1', boxShadow: '0 4px 12px rgba(15,23,42,0.08)' } }}>
                {ES_IMAGEN.includes(item.ext) ? (
                  <PhotoView src={item.url}>
                    <CardMedia component="img" height="120" image={item.url} alt={`Ticket ${item.id}`} sx={{ objectFit: 'cover', cursor: 'zoom-in' }} />
                  </PhotoView>
                ) : (
                  <CardActionArea href={item.url} target="_blank" rel="noreferrer">
                    <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={{ height: 120, bgcolor: '#f8fafc' }}>
                      <DescriptionOutlinedIcon sx={{ fontSize: 34, color: '#b91c1c' }} />
                      <Typography variant="caption" fontWeight={600} color="#475569">
                        {(item.ext || 'archivo').toUpperCase()} · Ver
                      </Typography>
                    </Stack>
                  </CardActionArea>
                )}
              </Card>
            </Grid>
          ))}
        </Grid>
      </PhotoProvider>
    )}
  </TarjetaEditor>
);

const MINIATURA_SX = { height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#f8fafc' };

const Miniatura = ({ url, ext, alt }) =>
  ES_IMAGEN.includes(ext) ? (
    <PhotoView src={url}>
      <CardMedia component="img" height="120" image={url} alt={alt} sx={{ objectFit: 'cover', cursor: 'zoom-in' }} />
    </PhotoView>
  ) : (
    <CardActionArea href={url} target="_blank" rel="noreferrer">
      <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={MINIATURA_SX}>
        <DescriptionOutlinedIcon sx={{ fontSize: 34, color: '#b91c1c' }} />
        <Typography variant="caption" fontWeight={600} color="#475569">{(ext || 'archivo').toUpperCase()} · Ver</Typography>
      </Stack>
    </CardActionArea>
  );

const BotonArchivo = ({ titulo, icono, onArchivos, multiple = false, variante = 'icono' }) => (
  <Tooltip title={titulo}>
    {variante === 'icono' ? (
      <IconButton component="label" size="small" sx={{ color: '#334155' }} aria-label={titulo}>
        {icono}
        <input hidden type="file" accept={ACEPTA_EVIDENCIA} multiple={multiple} onChange={(e) => { onArchivos(e.target.files); e.target.value = ''; }} />
      </IconButton>
    ) : (
      <ButtonBase
        component="label"
        sx={{
          width: '100%', height: '100%', minHeight: 158, borderRadius: 2, border: '1.5px dashed #cbd5e1', bgcolor: '#f8fafc',
          display: 'flex', flexDirection: 'column', gap: 0.75, color: '#475569', '&:hover': { borderColor: '#0f172a', bgcolor: '#f1f5f9' },
        }}
      >
        {icono}
        <Typography variant="caption" fontWeight={700}>{titulo}</Typography>
        <Typography variant="caption" color="#94a3b8" sx={{ px: 1, textAlign: 'center', lineHeight: 1.2 }}>Fotos o PDF · hasta {MAXIMO_MB_EVIDENCIA} MB</Typography>
        <input hidden type="file" accept={ACEPTA_EVIDENCIA} multiple={multiple} onChange={(e) => { onArchivos(e.target.files); e.target.value = ''; }} />
      </ButtonBase>
    )}
  </Tooltip>
);

const PieDeTarjeta = ({ children, tono = 'normal' }) => (
  <Stack
    direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}
    sx={{ px: 1, py: 0.5, borderTop: '1px solid #e2e8f0', bgcolor: tono === 'nuevo' ? '#f0fdf4' : tono === 'quitado' ? '#fef2f2' : '#fff' }}
  >
    {children}
  </Stack>
);

export const EvidenciasEditables = ({ tickets, quitados, nuevos, onQuitar, onRestaurar, onReemplazar, onAgregar, onDescartarNuevo }) => {
  const quedan = tickets.length - quitados.size + nuevos.length;
  const reemplazos = new Map(nuevos.filter((n) => n.reemplazaA).map((n) => [String(n.reemplazaA), n]));
  return (
    <TarjetaEditor
      titulo="Tickets y evidencia"
      extra={<Chip size="small" label={`${quedan} ${quedan === 1 ? 'archivo' : 'archivos'}`} sx={CHIP_NEUTRO_SX} />}
    >
      <PhotoProvider>
        <Grid container spacing={1.5}>
          {tickets.map((item) => {
            const id = String(item.id);
            const quitado = quitados.has(id);
            const reemplazo = reemplazos.get(id);
            return (
              <Grid key={id} size={{ xs: 6, sm: 4 }}>
                <Card variant="outlined" sx={{ borderRadius: 2, borderColor: quitado ? '#fecaca' : '#e2e8f0', overflow: 'hidden' }}>
                  <Box sx={{ opacity: quitado ? 0.35 : 1, filter: quitado ? 'grayscale(1)' : 'none' }}>
                    <Miniatura url={item.url} ext={item.ext} alt={`Ticket ${id}`} />
                  </Box>
                  {quitado ? (
                    <PieDeTarjeta tono="quitado">
                      <Typography variant="caption" fontWeight={700} color="#b91c1c" noWrap>
                        {reemplazo ? 'Se reemplaza' : 'Se quitará'}
                      </Typography>
                      <Tooltip title="Deshacer">
                        <IconButton size="small" onClick={() => onRestaurar(id)} aria-label="Deshacer"><UndoIcon fontSize="small" /></IconButton>
                      </Tooltip>
                    </PieDeTarjeta>
                  ) : (
                    <PieDeTarjeta>
                      <BotonArchivo titulo="Reemplazar" icono={<SwapHorizIcon fontSize="small" />} onArchivos={(archivos) => onReemplazar(id, archivos)} />
                      <Tooltip title="Quitar">
                        <IconButton size="small" onClick={() => onQuitar(id)} sx={{ color: '#b91c1c' }} aria-label="Quitar"><CloseIcon fontSize="small" /></IconButton>
                      </Tooltip>
                    </PieDeTarjeta>
                  )}
                </Card>
              </Grid>
            );
          })}
          {nuevos.map((nuevo) => (
            <Grid key={nuevo.clave} size={{ xs: 6, sm: 4 }}>
              <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#86efac', overflow: 'hidden' }}>
                <Miniatura url={nuevo.vista} ext={nuevo.ext} alt={nuevo.archivo.name} />
                <PieDeTarjeta tono="nuevo">
                  <Typography variant="caption" fontWeight={700} color="#15803d" noWrap title={nuevo.archivo.name}>
                    {nuevo.reemplazaA ? 'Reemplazo' : 'Nuevo'}
                  </Typography>
                  <Tooltip title="Descartar">
                    <IconButton size="small" onClick={() => onDescartarNuevo(nuevo.clave)} aria-label="Descartar"><CloseIcon fontSize="small" /></IconButton>
                  </Tooltip>
                </PieDeTarjeta>
              </Card>
            </Grid>
          ))}
          <Grid size={{ xs: 6, sm: 4 }}>
            <BotonArchivo variante="tarjeta" multiple titulo="Agregar archivos" icono={<AddPhotoAlternateOutlinedIcon />} onArchivos={onAgregar} />
          </Grid>
        </Grid>
      </PhotoProvider>
      {(quitados.size > 0 || nuevos.length > 0) && (
        <Typography variant="caption" color="#b45309" sx={{ display: 'block', mt: 1.5 }}>
          Los cambios en la evidencia se aplican al darle Guardar.
        </Typography>
      )}
    </TarjetaEditor>
  );
};
