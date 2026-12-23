import { useEffect, useState } from 'react';
import {
  Avatar, Box, Button, Chip, CircularProgress, IconButton, Paper, Stack, Tooltip, Typography,
} from '@mui/material';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import LogoutIcon from '@mui/icons-material/Logout';
import ComputerOutlinedIcon from '@mui/icons-material/ComputerOutlined';
import AspectRatioIcon from '@mui/icons-material/AspectRatio';
import { toast } from 'react-toastify';
import { version } from '../../package.json';
import { useAuthStore } from '../store/useAuthStore';
import { antiguedad, fechaLarga, iniciales, nombreDeRol } from '../utils/perfil';
import { obtenerMiPerfil } from '../services/usuarios';
import { TAMANOS, puedeCambiarZoom, useZoomApp } from '../utils/useZoomApp';
import { DialogoNovedades } from '../components/DialogoNovedades';
import {
  CARD_SX, CHIP_INFO_SX, CHIP_NEUTRO_SX, DARK_BTN_SX, GHOST_BTN_SX, PAGE_OVERLINE_SX, PAGE_SHELL_SX, SECTION_LABEL_SX,
} from '../styles/estilosTabla';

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
  <Paper elevation={0} sx={{ ...CARD_SX, borderRadius: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Box sx={{ ...ICONO_SX, bgcolor: tinte, color }}>{icono}</Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography fontWeight={800} color="#0f172a">{titulo}</Typography>
        {subtitulo && <Typography variant="caption" color="#64748b">{subtitulo}</Typography>}
      </Box>
      {accion}
    </Stack>
    {children}
  </Paper>
);

const Dato = ({ etiqueta, valor }) => (
  <Box>
    <Typography sx={{ ...SECTION_LABEL_SX, textTransform: 'uppercase' }}>{etiqueta}</Typography>
    <Typography variant="body2" fontWeight={700} color="#0f172a" sx={{ mt: 0.25 }}>{valor}</Typography>
  </Box>
);

const SIN_CAPTURAR = 'Sin capturar';

const Renglon = ({ etiqueta, children, ayuda }) => (
  <Box
    sx={{
      display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '180px minmax(0, 1fr)' }, gap: { xs: 0.25, sm: 2 },
      alignItems: 'center', py: 1.5, borderTop: '1px solid #f1f5f9', '&:first-of-type': { borderTop: 'none' },
    }}
  >
    <Typography sx={{ ...SECTION_LABEL_SX, textTransform: 'uppercase' }}>{etiqueta}</Typography>
    <Box sx={{ minWidth: 0 }}>
      {children}
      {ayuda && <Typography variant="caption" color="#94a3b8" sx={{ display: 'block' }}>{ayuda}</Typography>}
    </Box>
  </Box>
);

const Valor = ({ children, vacio }) => (
  <Typography variant="body2" fontWeight={vacio ? 500 : 700} color={vacio ? '#94a3b8' : '#0f172a'} sx={{ wordBreak: 'break-word' }}>
    {children}
  </Typography>
);

const Contrasena = ({ valor }) => {
  const [visible, setVisible] = useState(false);
  if (!valor) return <Valor vacio>No disponible</Valor>;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(valor);
      toast.success('Contraseña copiada.');
    } catch {
      toast.error('No se pudo copiar.');
    }
  };

  return (
    <Stack direction="row" alignItems="center" spacing={0.5}>
      <Typography
        variant="body2" fontWeight={700} color="#0f172a"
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
          <IconButton size="small" onClick={copiar} aria-label="Copiar contraseña">
            <ContentCopyIcon sx={{ fontSize: 16 }} />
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
      tinte="#eef2ff"
      color="#4338ca"
      titulo="Datos de la cuenta"
      subtitulo="El correo y la fecha de entrada los captura quien administra el Gestor de accesos"
    >
      {perfil === null ? (
        <CircularProgress size={20} sx={{ alignSelf: 'center', my: 2 }} />
      ) : (
        <Box>
          <Renglon etiqueta="Nombre"><Valor>{perfil.name || user?.name || 'Sin nombre'}</Valor></Renglon>
          <Renglon etiqueta="Correo de la empresa">
            {correo ? (
              <Typography component="a" href={`mailto:${correo}`} variant="body2" fontWeight={700} sx={{ color: '#1d4ed8', textDecoration: 'none', wordBreak: 'break-all', '&:hover': { textDecoration: 'underline' } }}>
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
            <Typography variant="caption" color="#b45309" sx={{ display: 'block', mt: 1 }}>{error}</Typography>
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
      tinte="#eff6ff"
      color="#1d4ed8"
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
          <Typography variant="caption" color="#64748b">Se guarda para tu usuario en esta computadora.</Typography>
        </>
      ) : (
        <Typography variant="body2" color="#64748b">Se elige en la app instalada. En el navegador usa Ctrl y + o −.</Typography>
      )}
    </Tarjeta>
  );
};

const Aplicacion = () => {
  const [verNovedades, setVerNovedades] = useState(false);
  const puedeBuscar = typeof window !== 'undefined' && typeof window.electron?.checkForUpdates === 'function';

  return (
    <Tarjeta
      icono={<ComputerOutlinedIcon fontSize="small" />}
      tinte="#f1f5f9"
      color="#334155"
      titulo="Aplicación"
      subtitulo="Lo que tiene instalado esta computadora"
    >
      <Stack direction="row" spacing={4} flexWrap="wrap" useFlexGap>
        <Dato etiqueta="Versión" valor={version} />
        <Dato etiqueta="Servidor" valor={servidor()} />
      </Stack>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Button variant="outlined" size="small" onClick={() => setVerNovedades(true)} sx={{ ...GHOST_BTN_SX, py: 0.6, px: 1.75 }}>
          Ver novedades
        </Button>
        {puedeBuscar && (
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              window.electron.checkForUpdates();
              toast.info('Buscando actualizaciones. Si hay una versión nueva te avisará.');
            }}
            sx={{ ...GHOST_BTN_SX, py: 0.6, px: 1.75 }}
          >
            Buscar actualizaciones
          </Button>
        )}
      </Stack>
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
          mt: 1, mb: 3, p: { xs: 2.5, md: 3.5 }, borderRadius: 3, color: '#fff',
          background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
          display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, gap: 2.5,
          flexDirection: { xs: 'column', sm: 'row' },
        }}
      >
        <Avatar sx={{ width: 72, height: 72, fontSize: '1.6rem', fontWeight: 800, bgcolor: '#fff', color: '#0f172a' }}>
          {iniciales(user?.name)}
        </Avatar>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h4" fontWeight={800} letterSpacing="-0.02em" sx={{ lineHeight: 1.15 }}>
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
            textTransform: 'none', fontWeight: 700, borderRadius: 2, color: '#fecaca', borderColor: 'rgba(254, 202, 202, 0.4)',
            '&:hover': { bgcolor: '#ef4444', color: '#fff', borderColor: '#ef4444' },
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
