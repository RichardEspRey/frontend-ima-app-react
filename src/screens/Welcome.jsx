import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box, Paper, Typography, Stack, Chip, Divider, Dialog, Collapse,
  DialogContent, IconButton, Button, ButtonBase, ToggleButton, ToggleButtonGroup, CircularProgress, keyframes
} from '@mui/material';
import RouteOutlinedIcon from '@mui/icons-material/RouteOutlined';
import SignpostOutlinedIcon from '@mui/icons-material/SignpostOutlined';
import FoundationOutlinedIcon from '@mui/icons-material/FoundationOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import NoCrashOutlinedIcon from '@mui/icons-material/NoCrashOutlined';
import TireRepairOutlinedIcon from '@mui/icons-material/TireRepairOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import TranslateIcon from '@mui/icons-material/Translate';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import { useAvisosStore } from '../store/useAvisosStore';
import { TEXTOS } from './welcomeTextos';
import { agruparAvisosPorFamilia } from '../utils/avisosHome';
import { useAuthStore } from '../store/useAuthStore';
import { obtenerMisKpis } from '../services/kpis';
import TarjetaKpi from '../components/Kpis/TarjetaKpi';
import DialogoMetaKpi from '../components/Kpis/DialogoMetaKpi';

import logoWhite from '../assets/images/logo_white.png';

// Las 6 tarjetas van en una sola retícula para que el número de columnas
// siempre divida exacto a 6 y no quede ninguna huérfana a media fila.
// El sidebar ocupa 280px fijos: por debajo de `lg` las 3 columnas darían
// tarjetas de menos de 250px.
const MOSAIC_SX = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
  gap: { xs: 2, lg: 2.5 },
};

const SECTION_LABEL_SX = {
  color: '#94a3b8', fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.68rem',
};
const CARD_SX = {
  p: { xs: 2.5, lg: 3 }, borderRadius: 2, border: '1px solid #e2e8f0',
  height: '100%', display: 'flex', flexDirection: 'column',
};
const BODY_SX = {
  color: '#475569', lineHeight: 1.65, fontSize: '0.875rem',
};
const ICON_BOX_SX = {
  width: 38, height: 38, borderRadius: 2, display: 'inline-flex',
  alignItems: 'center', justifyContent: 'center', flexShrink: 0,
};
const CLOSE_BTN_SX = {
  bgcolor: '#0f172a', fontWeight: 700, borderRadius: 2, px: 3,
  textTransform: 'none', boxShadow: 'none',
  '&:hover': { bgcolor: '#1e293b', boxShadow: '0 6px 16px rgba(15,23,42,0.22)' },
};

const AREA_AVISOS_SX = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' },
  gap: { xs: 2, lg: 2.5 },
  alignItems: 'start',
};
const COLUMNA_SX = { display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 2.5 }, minWidth: 0 };
const AVISOS_POR_TARJETA = 4;

// Cambio de vista: primero se desvanece lo actual (SALIDA_MS) y luego la vista
// nueva entra con un desplazamiento corto, tarjeta por tarjeta.
const SALIDA_MS = 220;
const SUAVE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const entrar = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
`;
const aparecer = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;
const ESCALONADO_SX = {
  '& > *': { animation: `${entrar} 0.6s ${SUAVE} backwards` },
  ...Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => [`& > *:nth-of-type(${i + 1})`, { animationDelay: `${i * 60}ms` }])
  ),
};

const IDIOMA_KEY = 'ima-home-idioma';
const leerIdioma = () => {
  try {
    return localStorage.getItem(IDIOMA_KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
};

const haceCuanto = (createdAt) => {
  const fecha = new Date(String(createdAt).replace(' ', 'T'));
  const min = Math.round((Date.now() - fecha.getTime()) / 60000);
  if (Number.isNaN(min)) return '';
  if (min < 1) return 'Justo ahora';
  if (min < 60) return `Hace ${min} min`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `Hace ${hrs} h`;
  return fecha.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
};

const ListaAvisos = ({ avisos, abrir }) => (
  <>
    <Stack divider={<Divider sx={{ borderColor: '#f1f5f9' }} />}>
      {avisos.slice(0, AVISOS_POR_TARJETA).map((a) => (
        <ButtonBase
          key={a.id}
          onClick={() => abrir?.(a)}
          sx={{
            display: 'flex', alignItems: 'flex-start', gap: 1, textAlign: 'left',
            py: 1, px: 1, borderRadius: 1.5,
            '&:hover': { bgcolor: '#f8fafc' },
          }}
        >
          <Box
            sx={{
              width: 7, height: 7, borderRadius: '50%', mt: 0.85, flexShrink: 0,
              bgcolor: a.leida ? 'transparent' : '#2563eb',
            }}
          />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={a.leida ? 600 : 800} color="#0f172a" noWrap>
              {a.titulo}
            </Typography>
            {a.subtitulo && (
              <Typography variant="caption" color="#64748b" noWrap sx={{ display: 'block' }}>
                {a.subtitulo}
              </Typography>
            )}
          </Box>
          <Typography variant="caption" color="#94a3b8" whiteSpace="nowrap" sx={{ mt: 0.25 }}>
            {haceCuanto(a.created_at)}
          </Typography>
        </ButtonBase>
      ))}
    </Stack>
    {avisos.length > AVISOS_POR_TARJETA && (
      <Typography variant="caption" color="#94a3b8" sx={{ display: 'block', px: 1, pt: 0.5, fontWeight: 600 }}>
        y {avisos.length - AVISOS_POR_TARJETA} más en la campana de notificaciones
      </Typography>
    )}
  </>
);

const SeccionAvisos = ({ grupo, abierta, onAlternar, abrir }) => {
  const { aspecto } = grupo.avisos[0];
  const Icono = aspecto.icono;
  const sinLeer = grupo.avisos.filter((a) => !a.leida).length;

  return (
    <Box>
      <ButtonBase
        onClick={onAlternar}
        sx={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 1.5, textAlign: 'left',
          py: 1, px: 1, borderRadius: 1.5,
          bgcolor: abierta ? '#f8fafc' : 'transparent',
          '&:hover': { bgcolor: '#f8fafc' },
        }}
      >
        <Box sx={{ ...ICON_BOX_SX, width: 32, height: 32, bgcolor: aspecto.fondo, color: aspecto.color }}>
          <Icono sx={{ fontSize: 18 }} />
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="body2" fontWeight={700} color="#0f172a" noWrap>
            {grupo.titulo}
          </Typography>
          <Typography variant="caption" color="#94a3b8" sx={{ display: 'block', lineHeight: 1.2 }}>
            {grupo.avisos.length} {grupo.avisos.length === 1 ? 'aviso' : 'avisos'}
          </Typography>
        </Box>
        {sinLeer > 0 ? (
          <Box
            title={`${sinLeer} sin leer`}
            sx={{
              minWidth: 30, height: 26, px: 1, borderRadius: 13, bgcolor: '#2563eb', color: '#fff',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: '0.85rem', fontVariantNumeric: 'tabular-nums',
            }}
          >
            {sinLeer}
          </Box>
        ) : (
          <Typography variant="caption" fontWeight={700} color="#94a3b8" whiteSpace="nowrap">
            Al día
          </Typography>
        )}
        {abierta ? <ExpandLessIcon sx={{ color: '#94a3b8' }} /> : <ExpandMoreIcon sx={{ color: '#94a3b8' }} />}
      </ButtonBase>
      <Collapse in={abierta} unmountOnExit>
        <Box sx={{ pl: 5.5, pb: 1 }}>
          <ListaAvisos avisos={grupo.avisos} abrir={abrir} />
        </Box>
      </Collapse>
    </Box>
  );
};

const FamiliaAvisos = ({ familia, abrir }) => {
  const [abierta, setAbierta] = useState(null);

  return (
    <Paper elevation={0} sx={{ ...CARD_SX, height: 'auto', p: { xs: 2, lg: 2.5 } }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 0.75 }}>
        <Typography variant="subtitle1" fontWeight={800} color="#0f172a" letterSpacing="-0.01em" sx={{ flexGrow: 1, minWidth: 0 }} noWrap>
          {familia.nombre}
        </Typography>
        <Chip
          label={familia.sinLeer > 0 ? `${familia.sinLeer} sin leer` : 'Todo leído'}
          size="small"
          sx={{
            fontWeight: 700, fontSize: '0.7rem', flexShrink: 0,
            bgcolor: familia.sinLeer > 0 ? '#eff6ff' : '#f1f5f9',
            color: familia.sinLeer > 0 ? '#1d4ed8' : '#64748b',
          }}
        />
      </Stack>
      <Stack divider={<Divider sx={{ borderColor: '#f1f5f9' }} />} sx={{ mx: -1 }}>
        {familia.grupos.map((g) => (
          <SeccionAvisos
            key={g.tipo}
            grupo={g}
            abierta={abierta === g.tipo}
            onAlternar={() => setAbierta((actual) => (actual === g.tipo ? null : g.tipo))}
            abrir={abrir}
          />
        ))}
      </Stack>
    </Paper>
  );
};

const ResumenAvisos = () => {
  const avisos = useAvisosStore((e) => e.avisos);
  const abrir = useAvisosStore((e) => e.abrir);

  const familias = useMemo(() => agruparAvisosPorFamilia(avisos), [avisos]);
  const sinLeer = familias.reduce((suma, f) => suma + f.sinLeer, 0);

  const encabezado = (
    <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ px: 0.5, mb: -0.5 }}>
      <Typography variant="overline" sx={SECTION_LABEL_SX}>Notificaciones</Typography>
      {sinLeer > 0 && (
        <Typography variant="caption" fontWeight={700} color="#1d4ed8">
          {sinLeer} sin leer en total
        </Typography>
      )}
    </Stack>
  );

  if (familias.length === 0) {
    return (
      <Box sx={{ ...COLUMNA_SX, ...ESCALONADO_SX }}>
        {encabezado}
        <Paper elevation={0} sx={{ ...CARD_SX, alignItems: 'center', textAlign: 'center', py: 6 }}>
          <Box sx={{ ...ICON_BOX_SX, width: 52, height: 52, bgcolor: '#f1f5f9', color: '#94a3b8', mb: 1.5 }}>
            <NotificationsNoneIcon />
          </Box>
          <Typography fontWeight={800} color="#0f172a">No tienes notificaciones</Typography>
          <Typography sx={{ ...BODY_SX, mt: 0.5 }}>
            Aquí verás un resumen de los avisos que recibas, separados por tipo.
          </Typography>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ ...COLUMNA_SX, ...ESCALONADO_SX }}>
      {encabezado}
      {familias.map((familia) => (
        <FamiliaAvisos key={familia.id} familia={familia} abrir={abrir} />
      ))}
    </Box>
  );
};

const PanelIndicadores = () => {
  const permisos = useAuthStore((e) => e.userPermissions);
  const puedeEditar = permisos?.kpis_metas === true;
  const [kpis, setKpis] = useState(null);
  const [error, setError] = useState('');
  const [editando, setEditando] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setKpis(await obtenerMisKpis());
      setError('');
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los indicadores.');
      setKpis((previos) => previos ?? []);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const vacio = (titulo, texto) => (
    <Paper elevation={0} sx={{ ...CARD_SX, alignItems: 'center', textAlign: 'center', py: 6, borderStyle: 'dashed', bgcolor: '#fafbfc' }}>
      <Box sx={{ ...ICON_BOX_SX, width: 52, height: 52, bgcolor: '#f1f5f9', color: '#94a3b8', mb: 1.5 }}>
        <InsightsOutlinedIcon />
      </Box>
      <Typography fontWeight={800} color="#0f172a">{titulo}</Typography>
      <Typography sx={{ ...BODY_SX, mt: 0.5 }}>{texto}</Typography>
    </Paper>
  );

  let contenido;
  if (kpis === null) {
    contenido = (
      <Paper elevation={0} sx={{ ...CARD_SX, alignItems: 'center', py: 6 }}>
        <CircularProgress size={24} />
      </Paper>
    );
  } else if (error && kpis.length === 0) {
    contenido = vacio('No se pudieron cargar', error);
  } else if (kpis.length === 0) {
    contenido = vacio('Sin indicadores asignados', 'Cuando te asignen KPIs en el Gestor de KPIs aparecerán aquí, mes por mes.');
  } else {
    contenido = kpis.map((kpi) => (
      <TarjetaKpi key={kpi.clave} kpi={kpi} onEditar={puedeEditar ? setEditando : undefined} />
    ));
  }

  return (
    <Box sx={{ ...COLUMNA_SX, ...ESCALONADO_SX, position: { lg: 'sticky' }, top: { lg: 16 } }}>
      <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ px: 0.5, mb: -0.5 }}>
        <Typography variant="overline" sx={SECTION_LABEL_SX}>Indicadores</Typography>
        <Typography variant="caption" color="#94a3b8" fontWeight={600}>Últimos 12 meses</Typography>
      </Stack>
      {contenido}
      <DialogoMetaKpi kpi={editando} onClose={() => setEditando(null)} onGuardado={cargar} />
    </Box>
  );
};

const CardHeader = ({ icon, accent, tint, eyebrow, title }) => (
  <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5 }}>
    <Box sx={{ ...ICON_BOX_SX, bgcolor: tint, color: accent }}>{icon}</Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="overline" sx={SECTION_LABEL_SX}>{eyebrow}</Typography>
      <Typography variant="h6" fontWeight={800} color="#0f172a" letterSpacing="-0.02em" sx={{ lineHeight: 1.2 }}>
        {title}
      </Typography>
    </Box>
  </Stack>
);

const PolicyCard = ({ icon, accent, tint, eyebrow, title, teaser, cta, onClick }) => (
  <ButtonBase
    onClick={onClick}
    sx={{
      width: '100%', height: '100%', textAlign: 'left', borderRadius: 2,
      display: 'block', transition: 'transform 0.15s',
      '&:hover': { transform: 'translateY(-3px)' },
      '&:hover .policy-paper': { borderColor: accent, boxShadow: '0 10px 24px rgba(15,23,42,0.10)' },
      '&:hover .policy-cta': { color: accent, gap: 1.25 },
      '&:focus-visible .policy-paper': { borderColor: accent, outline: `2px solid ${accent}`, outlineOffset: 2 },
    }}
  >
    <Paper
      elevation={0}
      className="policy-paper"
      sx={{ ...CARD_SX, transition: 'border-color 0.15s, box-shadow 0.15s' }}
    >
      <CardHeader icon={icon} accent={accent} tint={tint} eyebrow={eyebrow} title={title} />

      <Typography sx={{ ...BODY_SX, flexGrow: 1 }}>{teaser}</Typography>

      <Stack
        direction="row" alignItems="center" gap={0.75}
        className="policy-cta"
        sx={{ mt: 1.5, color: '#94a3b8', fontWeight: 700, fontSize: '0.78rem', transition: 'color 0.15s, gap 0.15s' }}
      >
        {cta} <ArrowForwardIcon sx={{ fontSize: 15 }} />
      </Stack>
    </Paper>
  </ButtonBase>
);

const PolicyDialogHeader = ({ icon, accent, tint, title, onClose }) => (
  <Stack direction="row" alignItems="flex-start" spacing={2} sx={{ mb: 2.5 }}>
    <Box sx={{ ...ICON_BOX_SX, width: 46, height: 46, bgcolor: tint, color: accent }}>{icon}</Box>
    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
      <Typography variant="overline" sx={SECTION_LABEL_SX}>IMA EXPRESS LLC</Typography>
      <Typography variant="h5" fontWeight={800} color="#0f172a" letterSpacing="-0.02em" sx={{ lineHeight: 1.2 }}>
        {title}
      </Typography>
    </Box>
    <IconButton onClick={onClose} sx={{ color: '#94a3b8', mt: -0.5, mr: -1 }}>
      <CloseIcon />
    </IconButton>
  </Stack>
);

const POLITICAS = [
  { clave: 'general', icon: <MenuBookOutlinedIcon />, accent: '#4338ca', tint: '#eef2ff' },
  { clave: 'calidad', icon: <FactCheckOutlinedIcon />, accent: '#b45309', tint: '#fef3c7' },
  { clave: 'seguridad', icon: <NoCrashOutlinedIcon />, accent: '#0f766e', tint: '#f0fdfa' },
];

const PARRAFO_DIALOGO_SX = { ...BODY_SX, fontSize: '0.925rem' };

const SelectorIdioma = ({ idioma, onChange }) => (
  <Stack
    direction="row"
    alignItems="center"
    sx={{
      position: 'absolute', top: { xs: 12, sm: 16 }, right: { xs: 12, sm: 16 }, zIndex: 1,
      bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 2, backdropFilter: 'blur(4px)', p: 0.25,
    }}
  >
  <TranslateIcon sx={{ fontSize: 15, color: 'rgba(226,232,240,0.7)', mx: 0.5 }} />
  <ToggleButtonGroup
    exclusive
    size="small"
    value={idioma}
    onChange={(_, v) => v && onChange(v)}
    aria-label="Idioma"
    sx={{
      '& .MuiToggleButton-root': {
        border: 'none', color: 'rgba(226,232,240,0.7)', fontWeight: 700, fontSize: '0.72rem',
        px: 1.1, py: 0.4, borderRadius: '6px !important', transition: 'background-color .25s, color .25s',
        '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' },
      },
      '& .Mui-selected': { bgcolor: '#fff !important', color: '#0f172a !important' },
    }}
  >
    <ToggleButton value="es">ES</ToggleButton>
    <ToggleButton value="en">EN</ToggleButton>
  </ToggleButtonGroup>
  </Stack>
);

export const Welcome = () => {
  const [verPoliticas, setVerPoliticas] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [idioma, setIdioma] = useState(leerIdioma);
  // La política se conserva al cerrar para que el diálogo no se vacíe mientras se desvanece.
  const [openPolicy, setOpenPolicy] = useState(null);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const temporizador = useRef(null);
  const t = TEXTOS[idioma];
  const closePolicy = () => setDialogoAbierto(false);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const cambiarIdioma = (nuevo) => {
    setIdioma(nuevo);
    try {
      localStorage.setItem(IDIOMA_KEY, nuevo);
    } catch {
      // Sin localStorage el idioma solo dura mientras la pantalla esté abierta.
    }
  };

  const alternarVista = () => {
    if (saliendo) return;
    setSaliendo(true);
    temporizador.current = setTimeout(() => {
      setVerPoliticas((v) => !v);
      setSaliendo(false);
    }, SALIDA_MS);
  };

  const desvanecer = {
    transition: `opacity ${SALIDA_MS}ms ease, transform ${SALIDA_MS}ms ease`,
    opacity: saliendo ? 0 : 1,
  };

  const dialogo = POLITICAS.find((p) => p.clave === openPolicy);
  const textoDialogo = dialogo && t[dialogo.clave];

  return (
    /* Sin padding ni minHeight: DashboardLayout ya los aplica y es quien hace scroll. */
    <Box>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3, lg: 4 }, mb: { xs: 2, lg: 2.5 }, borderRadius: 3,
          position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(120deg, #0f172a 0%, #1e293b 55%, #334155 100%)',
        }}
      >
        <Box
          sx={{
            position: 'absolute', top: -120, right: -80, width: 380, height: 380, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(148,163,184,0.22) 0%, rgba(15,23,42,0) 70%)',
            pointerEvents: 'none',
          }}
        />

        <SelectorIdioma idioma={idioma} onChange={cambiarIdioma} />

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ xs: 'flex-start', md: 'center' }}
          spacing={{ xs: 2.5, md: 4 }}
          sx={{ position: 'relative' }}
        >
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Box
              component="img"
              src={logoWhite}
              alt="IMA EXPRESS"
              sx={{ height: { xs: 26, sm: 30, lg: 34 }, mb: { xs: 1.5, lg: 2 }, objectFit: 'contain' }}
            />
            <Typography
              variant="overline"
              sx={{ color: 'rgba(226,232,240,0.65)', fontWeight: 700, letterSpacing: '0.12em', fontSize: '0.68rem', display: 'block', lineHeight: 1 }}
            >
              {t.quienesSomos}
            </Typography>
            <Typography
              variant="h3"
              fontWeight={800}
              letterSpacing="-0.02em"
              sx={{ color: '#fff', mt: 0.75, fontSize: { xs: '1.45rem', sm: '1.65rem', lg: '1.9rem' } }}
            >
              {t.bienvenida}
            </Typography>
            <Typography
              key={`${verPoliticas}-${idioma}`}
              sx={{
                color: 'rgba(226,232,240,0.75)', mt: 0.75, maxWidth: 680, lineHeight: 1.55, fontSize: '0.875rem',
                animation: `${aparecer} 0.5s ease backwards`, ...desvanecer,
              }}
            >
              {verPoliticas ? t.introPoliticas : t.introAvisos}
            </Typography>
          </Box>

          <Button
            onClick={alternarVista}
            variant="contained"
            sx={{
              flexShrink: 0, bgcolor: '#fff', color: '#0f172a', fontWeight: 700,
              textTransform: 'none', borderRadius: 2, px: 2.5, py: 1.1, boxShadow: 'none',
              transition: `background-color .25s, box-shadow .25s ${SUAVE}`,
              '&:hover': { bgcolor: '#e2e8f0', boxShadow: '0 6px 16px rgba(0,0,0,0.25)' },
            }}
          >
            <Stack
              key={`${verPoliticas}-${idioma}`}
              direction="row" alignItems="center" gap={1}
              sx={{ animation: `${aparecer} 0.45s ease backwards`, ...desvanecer }}
            >
              {verPoliticas && <ArrowBackIcon sx={{ fontSize: 18 }} />}
              {verPoliticas ? t.volver : t.verPoliticas}
              {!verPoliticas && <ArrowForwardIcon sx={{ fontSize: 18 }} />}
            </Stack>
          </Button>
        </Stack>
      </Paper>

      {/* La key monta de nuevo la vista para que sus tarjetas vuelvan a entrar escalonadas. */}
      <Box key={verPoliticas ? 'politicas' : 'avisos'} sx={desvanecer}>
        {!verPoliticas ? (
          <Box sx={AREA_AVISOS_SX}>
            <ResumenAvisos />
            <PanelIndicadores />
          </Box>
        ) : (
          <Box sx={{ ...MOSAIC_SX, ...ESCALONADO_SX }}>

            <Paper elevation={0} sx={CARD_SX}>
              <CardHeader icon={<RouteOutlinedIcon />} accent="#4338ca" tint="#eef2ff" eyebrow={t.mision.eyebrow} title={t.mision.titulo} />
              <Typography sx={BODY_SX}>{t.mision.texto}</Typography>
            </Paper>

            <Paper elevation={0} sx={CARD_SX}>
              <CardHeader icon={<SignpostOutlinedIcon />} accent="#0f766e" tint="#f0fdfa" eyebrow={t.vision.eyebrow} title={t.vision.titulo} />
              <Typography sx={BODY_SX}>{t.vision.texto}</Typography>
            </Paper>

            <Paper elevation={0} sx={CARD_SX}>
              <CardHeader icon={<FoundationOutlinedIcon />} accent="#b45309" tint="#fef3c7" eyebrow={t.valores.eyebrow} title={t.valores.titulo} />
              <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mb: 1.5 }}>
                {t.valores.lista.map((valor) => (
                  <Chip
                    key={valor}
                    label={valor}
                    size="small"
                    sx={{
                      fontWeight: 700, fontSize: '0.72rem', bgcolor: '#f1f5f9',
                      color: '#334155', border: '1px solid #e2e8f0',
                    }}
                  />
                ))}
              </Stack>
              <Typography sx={BODY_SX}>{t.valores.texto}</Typography>
            </Paper>

            {POLITICAS.map(({ clave, icon, accent, tint }) => (
              <PolicyCard
                key={clave}
                icon={icon}
                accent={accent}
                tint={tint}
                eyebrow={t.politica}
                title={t[clave].titulo}
                teaser={t[clave].resumen}
                cta={t.leerCompleta}
                onClick={() => { setOpenPolicy(clave); setDialogoAbierto(true); }}
              />
            ))}

          </Box>
        )}
      </Box>

      <Dialog open={dialogoAbierto && Boolean(dialogo)} onClose={closePolicy} maxWidth="md" fullWidth scroll="paper" PaperProps={{ sx: { borderRadius: 3 } }}>
        {dialogo && (
          <DialogContent sx={{ p: { xs: 3, md: 4.5 } }}>
            <PolicyDialogHeader icon={dialogo.icon} accent={dialogo.accent} tint={dialogo.tint} title={textoDialogo.titulo} onClose={closePolicy} />
            <Divider sx={{ borderColor: '#f1f5f9', mb: 2.5 }} />

            <Stack spacing={2.5}>
              {textoDialogo.parrafos.map((p) => (
                <Typography key={p.slice(0, 24)} sx={PARRAFO_DIALOGO_SX}>{p}</Typography>
              ))}
            </Stack>

            {textoDialogo.anexo && (
              <Box sx={{ mt: 3.5, p: 3, borderRadius: 2, bgcolor: '#fafbfc', border: '1px solid #e2e8f0' }}>
                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                  <Box sx={{ ...ICON_BOX_SX, bgcolor: '#f0fdfa', color: '#0f766e' }}>
                    <TireRepairOutlinedIcon />
                  </Box>
                  <Box>
                    <Typography variant="overline" sx={SECTION_LABEL_SX}>{textoDialogo.anexo.eyebrow}</Typography>
                    <Typography variant="subtitle1" fontWeight={700} color="#0f172a" sx={{ lineHeight: 1.2 }}>
                      {textoDialogo.anexo.titulo}
                    </Typography>
                  </Box>
                </Stack>
                <Stack spacing={2}>
                  {textoDialogo.anexo.parrafos.map((p) => (
                    <Typography key={p.slice(0, 24)} sx={BODY_SX}>{p}</Typography>
                  ))}
                </Stack>
              </Box>
            )}

            <Stack direction="row" justifyContent="flex-end" sx={{ mt: 3.5 }}>
              <Button onClick={closePolicy} variant="contained" sx={CLOSE_BTN_SX}>{t.cerrar}</Button>
            </Stack>
          </DialogContent>
        )}
      </Dialog>
    </Box>
  );
};
