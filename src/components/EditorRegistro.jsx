import { Box, Button, ButtonBase, Card, CardActionArea, CardMedia, Chip, CircularProgress, Grid, IconButton, Paper, Stack, Tooltip, Typography } from '@/components/ui/piezas';
import { PhotoProvider, PhotoView } from 'react-photo-view';
import 'react-photo-view/dist/react-photo-view.css';
import {
  ArrowBack as ArrowBackIcon, DeleteOutline as DeleteOutlineIcon, Save as SaveIcon,
  DescriptionOutlined as DescriptionOutlinedIcon, AddPhotoAlternateOutlined as AddPhotoAlternateOutlinedIcon,
  SwapHoriz as SwapHorizIcon, Close as CloseIcon, Undo as UndoIcon,
} from './ui/iconos';
import { AvisoFaltan } from './ui/campoValidado';
import { ACEPTA_EVIDENCIA, MAXIMO_MB_EVIDENCIA } from '../utils/evidencias';
import {
  PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, CARD_SX, SECTION_LABEL_SX, DARK_BTN_SX, GHOST_BTN_SX, CHIP_SX,
} from '../styles/estilosTabla';

const BOTON_BORRAR_SX = {
  ...GHOST_BTN_SX,
  color: 'var(--red-700)',
  borderColor: 'var(--red-200)',
  '&:hover': { bgcolor: 'var(--red-50)', borderColor: 'var(--red-300)' },
};

const CHIP_NEUTRO_SX = { ...CHIP_SX, bgcolor: 'var(--surface-2)', color: 'var(--fg-muted)', border: '1px solid var(--line)' };

const ES_IMAGEN = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

export const CargandoEditor = () => (
  <Box sx={{ ...PAGE_SHELL_SX, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
    <CircularProgress size={28} />
  </Box>
);

export const EditorShell = ({ seccion, titulo, descripcion, onCancelar, onEliminar, onGuardar, faltan = 0, contenedor, children }) => (
  <Box sx={PAGE_SHELL_SX} ref={contenedor}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
      <Box>
        <Typography variant="overline" sx={PAGE_OVERLINE_SX}>{seccion}</Typography>
        <Typography variant="h4" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
          {titulo}
        </Typography>
        {descripcion && (
          <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>{descripcion}</Typography>
        )}
      </Box>
      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="center">
        <AvisoFaltan total={faltan} />
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={onCancelar} sx={GHOST_BTN_SX}>Cancelar</Button>
        <Button variant="outlined" startIcon={<DeleteOutlineIcon />} onClick={onEliminar} sx={BOTON_BORRAR_SX}>Eliminar</Button>
        <Button variant="contained" startIcon={<SaveIcon />} onClick={onGuardar} sx={DARK_BTN_SX}>Guardar cambios</Button>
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
          <Typography variant="caption" sx={{ ...SECTION_LABEL_SX, display: 'block' }}>
            {etiqueta}
          </Typography>
          <Typography
            variant={destacado ? 'h6' : 'body1'}
            fontWeight={destacado ? 650 : 600}
            color={destacado ? 'var(--fg)' : 'var(--fg-2)'}
            sx={{ mt: 0.25, fontVariantNumeric: 'lining-nums' }}
          >
            {valor || '—'}
          </Typography>
        </Grid>
      ))}
    </Grid>
  </Paper>
);

const MINIATURA_SX = { height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'var(--surface-2)' };

const Miniatura = ({ url, ext, alt }) =>
  ES_IMAGEN.includes(ext) ? (
    <PhotoView src={url}>
      <CardMedia component="img" height="120" image={url} alt={alt} sx={{ objectFit: 'cover', cursor: 'zoom-in' }} />
    </PhotoView>
  ) : (
    <CardActionArea href={url} target="_blank" rel="noreferrer">
      <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={MINIATURA_SX}>
        <DescriptionOutlinedIcon sx={{ fontSize: 34, color: 'var(--red-700)' }} />
        <Typography variant="caption" fontWeight={600} color="var(--fg-muted)">{(ext || 'archivo').toUpperCase()} · Ver</Typography>
      </Stack>
    </CardActionArea>
  );

const BotonArchivo = ({ titulo, icono, onArchivos, multiple = false, variante = 'icono' }) => (
  <Tooltip title={titulo}>
    {variante === 'icono' ? (
      <IconButton component="label" size="small" sx={{ color: 'var(--fg-2)' }} aria-label={titulo}>
        {icono}
        <input hidden type="file" accept={ACEPTA_EVIDENCIA} multiple={multiple} onChange={(e) => { onArchivos(e.target.files); e.target.value = ''; }} />
      </IconButton>
    ) : (
      <ButtonBase
        component="label"
        sx={{
          width: '100%', height: '100%', minHeight: 158, borderRadius: 2, border: '1.5px dashed var(--line-strong)', bgcolor: 'var(--surface-2)',
          display: 'flex', flexDirection: 'column', gap: 0.75, color: 'var(--fg-muted)', '&:hover': { borderColor: 'var(--marca-texto)', bgcolor: 'var(--surface-3)' },
        }}
      >
        {icono}
        <Typography variant="caption" fontWeight={600}>{titulo}</Typography>
        <Typography variant="caption" color="var(--fg-subtle)" sx={{ px: 1, textAlign: 'center', lineHeight: 1.2 }}>Fotos o PDF · hasta {MAXIMO_MB_EVIDENCIA} MB</Typography>
        <input hidden type="file" accept={ACEPTA_EVIDENCIA} multiple={multiple} onChange={(e) => { onArchivos(e.target.files); e.target.value = ''; }} />
      </ButtonBase>
    )}
  </Tooltip>
);

const PieDeTarjeta = ({ children, tono = 'normal' }) => (
  <Stack
    direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}
    sx={{ px: 1, py: 0.5, borderTop: '1px solid var(--line)', bgcolor: tono === 'nuevo' ? 'var(--green-50)' : tono === 'quitado' ? 'var(--red-50)' : 'var(--surface)' }}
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
                <Card variant="outlined" sx={{ borderRadius: 2, borderColor: quitado ? 'var(--red-200)' : 'var(--line)', overflow: 'hidden' }}>
                  <Box sx={{ opacity: quitado ? 0.35 : 1, filter: quitado ? 'grayscale(1)' : 'none' }}>
                    <Miniatura url={item.url} ext={item.ext} alt={`Ticket ${id}`} />
                  </Box>
                  {quitado ? (
                    <PieDeTarjeta tono="quitado">
                      <Typography variant="caption" fontWeight={600} color="var(--red-700)" noWrap>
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
                        <IconButton size="small" onClick={() => onQuitar(id)} sx={{ color: 'var(--red-700)' }} aria-label="Quitar"><CloseIcon fontSize="small" /></IconButton>
                      </Tooltip>
                    </PieDeTarjeta>
                  )}
                </Card>
              </Grid>
            );
          })}
          {nuevos.map((nuevo) => (
            <Grid key={nuevo.clave} size={{ xs: 6, sm: 4 }}>
              <Card variant="outlined" sx={{ borderRadius: 2, borderColor: 'var(--green-300)', overflow: 'hidden' }}>
                <Miniatura url={nuevo.vista} ext={nuevo.ext} alt={nuevo.archivo.name} />
                <PieDeTarjeta tono="nuevo">
                  <Typography variant="caption" fontWeight={600} color="var(--green-700)" noWrap title={nuevo.archivo.name}>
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
        <Typography variant="caption" color="var(--amber-700)" sx={{ display: 'block', mt: 1.5 }}>
          Los cambios en la evidencia se aplican al guardar.
        </Typography>
      )}
    </TarjetaEditor>
  );
};
