import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar, Box, Button, Chip, CircularProgress, IconButton, List, ListItemButton, ListItemText, Paper, Stack, Tooltip, Typography,
} from '@mui/material';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import LogoutIcon from '@mui/icons-material/Logout';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import ComputerOutlinedIcon from '@mui/icons-material/ComputerOutlined';
import { toast } from 'react-toastify';
import { version } from '../../package.json';
import { useAuthStore } from '../store/useAuthStore';
import { useAvisosStore } from '../store/useAvisosStore';
import { SOLO_CON_PERMISO, menuItemsConfig } from '../config/menuConfig';
import { obtenerMisKpis } from '../services/kpis';
import { formatoValor, resumenKpi, textoMeta, mesCorto } from '../utils/kpis';
import { COLORES_ESTADO } from '../components/Kpis/coloresKpi';
import { antiguedad, fechaLarga, iniciales, nombreDeRol, permisosEncendidos, seccionesConAcceso } from '../utils/perfil';
import { obtenerMiPerfil } from '../services/usuarios';
import {
  EVENTO_NOTIFICACIONES_LOCALES, leerIds, llaveOcultas, restaurarOcultas,
} from '../utils/notificacionesLocales';
import {
  CARD_SX, CHIP_INFO_SX, CHIP_NEUTRO_SX, GHOST_BTN_SX, PAGE_OVERLINE_SX, PAGE_SHELL_SX, SECTION_LABEL_SX,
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

const DatosCuenta = ({ user }) => {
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
          <Renglon etiqueta="Rol"><Valor>{nombreDeRol(perfil.type || user?.tipo_usuario)}</Valor></Renglon>
          {error && (
            <Typography variant="caption" color="#b45309" sx={{ display: 'block', mt: 1 }}>{error}</Typography>
          )}
        </Box>
      )}
    </Tarjeta>
  );
};

const Accesos = ({ secciones, encendidos, onIr }) => (
  <Tarjeta
    icono={<KeyOutlinedIcon fontSize="small" />}
    tinte="#eff6ff"
    color="#1d4ed8"
    titulo="Tus accesos"
    subtitulo={`${secciones.length} ${secciones.length === 1 ? 'sección' : 'secciones'} · ${encendidos} ${encendidos === 1 ? 'permiso' : 'permisos'} encendidos`}
  >
    {secciones.length === 0 ? (
      <Typography variant="body2" color="#94a3b8">Todavía no tienes secciones asignadas.</Typography>
    ) : (
      <List disablePadding sx={{ mx: -1, maxHeight: 360, overflowY: 'auto' }}>
        {secciones.map((s) => (
          <ListItemButton key={s.nombre} onClick={() => onIr(s.ruta)} sx={{ borderRadius: 2, py: 0.75 }}>
            <ListItemText
              primary={s.nombre}
              secondary={s.partes.length > 0 ? s.partes.join(' · ') : null}
              slotProps={{
                primary: { variant: 'body2', fontWeight: 700, color: '#0f172a' },
                secondary: { variant: 'caption', color: '#94a3b8', noWrap: true },
              }}
            />
            <ChevronRightIcon fontSize="small" sx={{ color: '#cbd5e1' }} />
          </ListItemButton>
        ))}
      </List>
    )}
    <Typography variant="caption" color="#94a3b8">
      Los accesos los reparte quien administra el Gestor de accesos.
    </Typography>
  </Tarjeta>
);

const Indicadores = ({ onIr }) => {
  const [kpis, setKpis] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    obtenerMisKpis()
      .then((lista) => { if (vigente) setKpis(lista); })
      .catch((err) => {
        if (!vigente) return;
        setError(err.message || 'No se pudieron cargar tus indicadores.');
        setKpis([]);
      });
    return () => { vigente = false; };
  }, []);

  let contenido;
  if (kpis === null) {
    contenido = <CircularProgress size={20} sx={{ alignSelf: 'center', my: 2 }} />;
  } else if (error) {
    contenido = <Typography variant="body2" color="#b91c1c">{error}</Typography>;
  } else if (kpis.length === 0) {
    contenido = <Typography variant="body2" color="#94a3b8">No tienes indicadores asignados.</Typography>;
  } else {
    contenido = (
      <Stack spacing={1}>
        {kpis.map((kpi) => {
          const { anterior } = resumenKpi(kpi);
          const color = anterior ? COLORES_ESTADO[anterior.estado] : COLORES_ESTADO.sin_meta;
          return (
            <Stack key={kpi.clave} direction="row" alignItems="center" spacing={1.5} sx={{ py: 0.5 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color.barra, flexShrink: 0 }} />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="body2" fontWeight={700} color="#0f172a" noWrap>{kpi.nombre}</Typography>
                <Typography variant="caption" color="#94a3b8">{textoMeta(kpi)}</Typography>
              </Box>
              {anterior && (
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="body2" fontWeight={800} color={color.texto} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatoValor(anterior.valor, kpi.decimales)} {kpi.unidad}
                  </Typography>
                  <Typography variant="caption" color="#94a3b8">{mesCorto(anterior.mes)}</Typography>
                </Box>
              )}
            </Stack>
          );
        })}
      </Stack>
    );
  }

  return (
    <Tarjeta
      icono={<InsightsOutlinedIcon fontSize="small" />}
      tinte="#f0fdf4"
      color="#15803d"
      titulo="Tus indicadores"
      subtitulo="El último mes cerrado de cada uno"
      accion={kpis?.length > 0 && (
        <Button size="small" onClick={() => onIr('/home')} sx={{ textTransform: 'none', fontWeight: 700 }}>
          Ver en Inicio
        </Button>
      )}
    >
      {contenido}
    </Tarjeta>
  );
};

const Notificaciones = ({ userId }) => {
  const avisos = useAvisosStore((e) => e.avisos);
  const [ocultas, setOcultas] = useState(() => leerIds(llaveOcultas(userId)).size);

  useEffect(() => {
    const releer = () => setOcultas(leerIds(llaveOcultas(userId)).size);
    releer();
    window.addEventListener(EVENTO_NOTIFICACIONES_LOCALES, releer);
    return () => window.removeEventListener(EVENTO_NOTIFICACIONES_LOCALES, releer);
  }, [userId]);

  const sinLeer = avisos.filter((a) => !a.leida).length;

  return (
    <Tarjeta
      icono={<NotificationsNoneIcon fontSize="small" />}
      tinte="#fef3c7"
      color="#b45309"
      titulo="Notificaciones"
      subtitulo="Lo leído y lo que quitas se guarda en esta computadora"
    >
      <Stack direction="row" spacing={4}>
        <Dato etiqueta="Sin leer" valor={sinLeer} />
        <Dato etiqueta="En la campana" valor={avisos.length} />
        <Dato etiqueta="Quitadas" valor={ocultas} />
      </Stack>
      <Box>
        <Button
          variant="outlined"
          size="small"
          disabled={ocultas === 0}
          onClick={() => {
            restaurarOcultas(userId);
            toast.success('Las notificaciones que quitaste volvieron a la campana.');
          }}
          sx={{ ...GHOST_BTN_SX, py: 0.6, px: 1.75 }}
        >
          Volver a mostrar las que quité
        </Button>
      </Box>
    </Tarjeta>
  );
};

const Aplicacion = () => {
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
      {puedeBuscar && (
        <Box>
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
        </Box>
      )}
    </Tarjeta>
  );
};

const Perfil = () => {
  const navigate = useNavigate();
  const user = useAuthStore((e) => e.user);
  const permisos = useAuthStore((e) => e.userPermissions);
  const logout = useAuthStore((e) => e.logout);

  const esAdmin = String(user?.tipo_usuario || '').toLowerCase() === 'admin';
  const secciones = useMemo(
    () => seccionesConAcceso(menuItemsConfig, permisos, esAdmin, SOLO_CON_PERMISO),
    [permisos, esAdmin]
  );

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
            <Chip size="small" label={nombreDeRol(user?.tipo_usuario)} sx={CHIP_INFO_SX} />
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

      <Box sx={{ mb: 3 }}>
        <DatosCuenta user={user} />
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, alignItems: 'start' }}>
        <Accesos secciones={secciones} encendidos={permisosEncendidos(permisos)} onIr={navigate} />
        <Stack spacing={3}>
          <Indicadores onIr={navigate} />
          <Notificaciones userId={user?.id} />
          <Aplicacion />
        </Stack>
      </Box>
    </Box>
  );
};

export default Perfil;
