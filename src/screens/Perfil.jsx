import { useEffect, useState } from 'react';
import {
  Avatar, Box, Button, Chip, IconButton, Paper, Stack, Tooltip, Typography,
} from '@/components/ui/piezas';
import {
  BadgeOutlined as BadgeOutlinedIcon, VisibilityOutlined as VisibilityOutlinedIcon,
  VisibilityOffOutlined as VisibilityOffOutlinedIcon, ContentCopy as ContentCopyIcon, Logout as LogoutIcon,
  ComputerOutlined as ComputerOutlinedIcon, AspectRatio as AspectRatioIcon,
} from '../components/ui/iconos';
import { toast } from 'react-toastify';
import { version } from '../../package.json';
import { useAuthStore } from '../store/useAuthStore';
import { antiguedad, fechaLarga, iniciales, nombreDeRol } from '../utils/perfil';
import { obtenerMiPerfil } from '../services/usuarios';
import { botonDeActualizacion, ejecutarActualizacion, puedeActualizar, useActualizacion } from '../utils/actualizacion';
import { TAMANOS, puedeCambiarZoom, useZoomApp } from '../utils/useZoomApp';
import { DialogoNovedades } from '../components/DialogoNovedades';
import {
  CARD_SX, CHIP_INFO_SX, CHIP_NEUTRO_SX, DARK_BTN_SX, GHOST_BTN_SX, PAGE_OVERLINE_SX, PAGE_SHELL_SX, SECTION_LABEL_SX,
} from '../styles/estilosTabla';
import { LineasCargando } from '@/components/ui/cargando';
import { Palomita } from '@/components/ui/palomita';
import { useCopiar } from '@/hooks/useCopiar';

const ICONO_SX = {
  width: 36, height: 36, borderRadius: 2, display: 'grid', placeItems: 'center', flexShrink: 0,
};

const servidor = () => {
  try {
    return new URL(import.meta.env.VITE_API_HOST).host;
  } catch {
    return import.meta.env.VITE_API_HOST || '—';
  }
};

const Tarjeta = ({ icono, tinte, color, titulo, subtitulo, accion, children }) => (
  <Paper elevation={0} sx={{ ...CARD_SX, borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Box sx={{ ...ICONO_SX, bgcolor: tinte, color }}>{icono}</Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography fontWeight={650} color="var(--fg)">{titulo}</Typography>
        {subtitulo && <Typography variant="caption" color="var(--fg-subtle)">{subtitulo}</Typography>}
      </Box>
      {accion}
    </Stack>
    {children}
  </Paper>
);

const Dato = ({ etiqueta, valor }) => (
  <Box>
    <Typography sx={{ ...SECTION_LABEL_SX }}>{etiqueta}</Typography>
    <Typography variant="body2" fontWeight={600} color="var(--fg)" sx={{ mt: 0.25 }}>{valor}</Typography>
  </Box>
);

const SIN_CAPTURAR = 'Sin capturar';

const Renglon = ({ etiqueta, children, ayuda }) => (
  <Box
    sx={{
      display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '180px minmax(0, 1fr)' }, gap: { xs: 0.25, sm: 2 },
      alignItems: 'center', py: 1.5, borderTop: '1px solid var(--line)', '&:first-of-type': { borderTop: 'none' },
    }}
  >
    <Typography sx={{ ...SECTION_LABEL_SX }}>{etiqueta}</Typography>
    <Box sx={{ minWidth: 0 }}>
      {children}
      {ayuda && <Typography variant="caption" color="var(--fg-subtle)" sx={{ display: 'block' }}>{ayuda}</Typography>}
    </Box>
  </Box>
);

const Valor = ({ children, vacio }) => (
  <Typography variant="body2" fontWeight={vacio ? 500 : 700} color={vacio ? 'var(--fg-subtle)' : 'var(--fg)'} sx={{ wordBreak: 'break-word' }}>
    {children}
  </Typography>
);

const Contrasena = ({ valor }) => {
  const [visible, setVisible] = useState(false);
  const [copiado, copiar] = useCopiar();
  if (!valor) return <Valor vacio>No disponible</Valor>;

  const copiarValor = async () => {
    try {
      await copiar(valor);
      toast.success('Contraseña copiada.');
    } catch {
      toast.error('No se pudo copiar.');
    }
  };

  return (
    <Stack direction="row" alignItems="center" spacing={0.5}>
      <Typography
        variant="body2" fontWeight={600} color="var(--fg)"
        sx={{ fontFamily: visible ? 'inherit' : 'monospace', letterSpacing: visible ? 0 : '0.15em', wordBreak: 'break-all' }}
      >
        {visible ? valor : '•'.repeat(Math.min(Math.max(valor.length, 8), 16))}
      </Typography>
      <Tooltip title={visible ? 'Ocultar' : 'Mostrar'}>
        <IconButton size="small" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
          {visible ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
        </IconButton>
      </Tooltip>
      {visible && (
        <Tooltip title="Copiar">
          <IconButton size="small" onClick={copiarValor} aria-label="Copiar contraseña">
            {copiado ? <Palomita className="se-dibuja text-(--green-700)" /> : <ContentCopyIcon sx={{ fontSize: 16 }} />}
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
};

const DatosCuenta = ({ user, rol }) => {
  const [perfil, setPerfil] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    obtenerMiPerfil()
      .then((datos) => { if (vigente) setPerfil(datos || {}); })
      .catch(() => {
        if (!vigente) return;
        setError('No se pudieron cargar el correo, la fecha de entrada ni la contraseña. Intenta más tarde.');
        setPerfil({});
      });
    return () => { vigente = false; };
  }, []);

  const fecha = fechaLarga(perfil?.fecha_ingreso);
  const tiempo = antiguedad(perfil?.fecha_ingreso);
  const correo = perfil?.correo;

  return (
    <Tarjeta
      icono={<BadgeOutlinedIcon fontSize="small" />}
      tinte="var(--indigo-50)"
      color="var(--indigo-700)"
      titulo="Datos de la cuenta"
      subtitulo="El correo y la fecha de entrada se administran en el Gestor de accesos"
    >
      {perfil === null ? (
        <LineasCargando filas={3} />
      ) : (
        <Box>
          <Renglon etiqueta="Nombre"><Valor>{perfil.name || user?.name || 'Sin nombre'}</Valor></Renglon>
          <Renglon etiqueta="Correo de la empresa">
            {correo ? (
              <Typography component="a" href={`mailto:${correo}`} variant="body2" fontWeight={600} sx={{ color: 'var(--blue-700)', textDecoration: 'none', wordBreak: 'break-all', '&:hover': { textDecoration: 'underline' } }}>
                {correo}
              </Typography>
            ) : <Valor vacio>{SIN_CAPTURAR}</Valor>}
          </Renglon>
          <Renglon etiqueta="Fecha de entrada" ayuda={tiempo ? `${tiempo} en IMA` : null}>
            <Valor vacio={!fecha}>{fecha || SIN_CAPTURAR}</Valor>
          </Renglon>
          <Renglon etiqueta="Contraseña"><Contrasena valor={perfil.pass} /></Renglon>
          <Renglon etiqueta="Usuario"><Valor>{perfil.user || user?.username || '—'}</Valor></Renglon>
          <Renglon etiqueta="Rol"><Valor>{rol}</Valor></Renglon>
          {error && (
            <Typography variant="caption" color="var(--amber-700)" sx={{ display: 'block', mt: 1 }}>{error}</Typography>
          )}
        </Box>
      )}
    </Tarjeta>
  );
};

const Tamano = () => {
  const [zoom, cambiarZoom] = useZoomApp();
  const opciones = zoom === null || TAMANOS.includes(zoom) ? TAMANOS : [...TAMANOS, zoom].sort((a, b) => a - b);

  return (
    <Tarjeta
      icono={<AspectRatioIcon fontSize="small" />}
      tinte="var(--blue-50)"
      color="var(--blue-700)"
      titulo="Tamaño de la app"
      subtitulo="Un tamaño menor muestra más información a la vez"
    >
      {puedeCambiarZoom() ? (
        <>
          <Box role="group" aria-label="Tamaño de la app" sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1 }}>
            {opciones.map((tamano) => (
              <Button
                key={tamano}
                size="small"
                variant={tamano === zoom ? 'contained' : 'outlined'}
                aria-pressed={tamano === zoom}
                onClick={() => cambiarZoom(tamano)}
                sx={tamano === zoom ? { ...DARK_BTN_SX, py: 0.6, px: 0.5, minWidth: 0 } : { ...GHOST_BTN_SX, py: 0.6, px: 0.5, minWidth: 0 }}
              >
                {tamano}%
              </Button>
            ))}
          </Box>
          <Typography variant="caption" color="var(--fg-subtle)">Se guarda para tu usuario en esta computadora.</Typography>
        </>
      ) : (
        <Typography variant="body2" color="var(--fg-subtle)">Se elige en la app instalada. En el navegador usa Ctrl y + o −.</Typography>
      )}
    </Tarjeta>
  );
};

const Aplicacion = () => {
  const [verNovedades, setVerNovedades] = useState(false);
  const actualizacion = useActualizacion();
  const boton = botonDeActualizacion(actualizacion);
  const destacar = boton.accion === 'descargar' || boton.accion === 'instalar';

  return (
    <Tarjeta
      icono={<ComputerOutlinedIcon fontSize="small" />}
      tinte="var(--surface-3)"
      color="var(--fg-2)"
      titulo="Aplicación"
    >
      <Stack direction="row" spacing={4} flexWrap="wrap" useFlexGap>
        <Dato etiqueta="Versión" valor={version} />
        <Dato etiqueta="Servidor" valor={servidor()} />
      </Stack>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Button variant="outlined" size="small" onClick={() => setVerNovedades(true)} sx={{ ...GHOST_BTN_SX, py: 0.6, px: 1.75 }}>
          Ver novedades
        </Button>
        {puedeActualizar() && (
          <Button
            variant={destacar ? 'contained' : 'outlined'}
            size="small"
            disabled={!boton.accion}
            onClick={() => ejecutarActualizacion(boton.accion)}
            sx={destacar ? { ...DARK_BTN_SX, py: 0.6, px: 1.75 } : { ...GHOST_BTN_SX, py: 0.6, px: 1.75 }}
          >
            {boton.texto}
          </Button>
        )}
      </Stack>
      {boton.nota && <Typography variant="caption" color="var(--fg-subtle)" role="status">{boton.nota}</Typography>}
      <DialogoNovedades open={verNovedades} onClose={() => setVerNovedades(false)} />
    </Tarjeta>
  );
};

const Perfil = () => {
  const user = useAuthStore((e) => e.user);
  const logout = useAuthStore((e) => e.logout);
  const rol = nombreDeRol(user?.tipo_usuario);

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Mi cuenta</Typography>

      <Paper
        elevation={0}
        sx={{
          mb: 3, p: { xs: 2.5, md: 3 }, borderRadius: 2, border: '1px solid var(--line)', bgcolor: 'var(--surface)',
          display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, gap: 2.5,
          flexDirection: { xs: 'column', sm: 'row' },
        }}
      >
        <Avatar sx={{ width: 64, height: 64, fontSize: '1.375rem', fontWeight: 600, borderRadius: 2, bgcolor: 'var(--accion-suave)', color: 'var(--marca-texto)' }}>
          {iniciales(user?.name)}
        </Avatar>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h4" component="h1" fontWeight={650} letterSpacing="-0.02em" sx={{ lineHeight: 1.15 }}>
            {user?.name || 'Sin nombre'}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
            <Chip size="small" label={rol} sx={CHIP_INFO_SX} />
            {user?.id && <Chip size="small" label={`ID ${user.id}`} sx={CHIP_NEUTRO_SX} />}
          </Stack>
        </Box>
        <Button
          variant="outlined"
          startIcon={<LogoutIcon />}
          onClick={logout}
          sx={{
            textTransform: 'none', fontWeight: 600, borderRadius: 2, color: 'var(--red-700)', borderColor: 'var(--line-strong)',
            '&:hover': { bgcolor: 'var(--red-50)', borderColor: 'var(--red-200)' },
          }}
        >
          Cerrar sesión
        </Button>
      </Paper>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 2fr) minmax(0, 1fr)' }, alignItems: 'start' }}>
        <DatosCuenta user={user} rol={rol} />
        <Stack spacing={3}>
          <Tamano />
          <Aplicacion />
        </Stack>
      </Box>
    </Box>
  );
};

export default Perfil;
