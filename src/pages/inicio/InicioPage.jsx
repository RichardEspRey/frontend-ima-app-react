import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box, Paper, Typography, Stack, Chip, Divider, Dialog, Collapse,
  DialogContent, IconButton, Button, ButtonBase, keyframes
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
import { agruparAvisosPorFamilia, useAvisosPublicados } from '../../features/notifications';
import { TEXTOS } from './textosInicio';

import logoWhite from '../../assets/images/logo_white.png';
import { COLOR, TINTE } from '../../shared/ui/tokens';

const MOSAIC_SX = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
  gap: { xs: 2, lg: 2.5 },
};

const SECTION_LABEL_SX = {
  color: COLOR.TENUE, fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.68rem',
};
const CARD_SX = {
  p: { xs: 2.5, lg: 3 }, borderRadius: 2, border: `1px solid ${COLOR.BORDE}`,
  height: '100%', display: 'flex', flexDirection: 'column',
};
const BODY_SX = {
  color: COLOR.TEXTO_SUAVE, lineHeight: 1.65, fontSize: '0.875rem',
};
const ICON_BOX_SX = {
  width: 38, height: 38, borderRadius: 2, display: 'inline-flex',
  alignItems: 'center', justifyContent: 'center', flexShrink: 0,
};
const CLOSE_BTN_SX = {
  bgcolor: COLOR.TINTA, fontWeight: 700, borderRadius: 2, px: 3,
  textTransform: 'none', boxShadow: 'none',
  '&:hover': { bgcolor: COLOR.TINTA_CLARA, boxShadow: '0 6px 16px rgba(15,23,42,0.22)' },
};

const AREA_AVISOS_SX = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' },
  gap: { xs: 2, lg: 2.5 },
  alignItems: 'start',
};
const COLUMNA_SX = { display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 2.5 }, minWidth: 0 };
const AVISOS_POR_TARJETA = 4;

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
    <Stack divider={<Divider sx={{ borderColor: COLOR.RELLENO }} />}>
      {avisos.slice(0, AVISOS_POR_TARJETA).map((a) => (
        <ButtonBase
          key={a.id}
          onClick={() => abrir?.(a)}
          sx={{
            display: 'flex', alignItems: 'flex-start', gap: 1, textAlign: 'left',
            py: 1, px: 1, borderRadius: 1.5,
            '&:hover': { bgcolor: COLOR.LIENZO },
          }}
        >
          <Box
            sx={{
              width: 7, height: 7, borderRadius: '50%', mt: 0.85, flexShrink: 0,
              bgcolor: a.leida ? 'transparent' : '#2563eb',
            }}
          />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={a.leida ? 600 : 800} color={COLOR.TINTA} noWrap>
              {a.titulo}
            </Typography>
            {a.subtitulo && (
              <Typography variant="caption" color={COLOR.APAGADO} noWrap sx={{ display: 'block' }}>
                {a.subtitulo}
              </Typography>
            )}
          </Box>
          <Typography variant="caption" color={COLOR.TENUE} whiteSpace="nowrap" sx={{ mt: 0.25 }}>
            {haceCuanto(a.created_at)}
          </Typography>
        </ButtonBase>
      ))}
    </Stack>
    {avisos.length > AVISOS_POR_TARJETA && (
      <Typography variant="caption" color={COLOR.TENUE} sx={{ display: 'block', px: 1, pt: 0.5, fontWeight: 600 }}>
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
          bgcolor: abierta ? COLOR.LIENZO : 'transparent',
          '&:hover': { bgcolor: COLOR.LIENZO },
        }}
      >
        <Box sx={{ ...ICON_BOX_SX, width: 32, height: 32, bgcolor: aspecto.fondo, color: aspecto.texto }}>
          <Icono sx={{ fontSize: 18 }} />
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="body2" fontWeight={700} color={COLOR.TINTA} noWrap>
            {grupo.titulo}
          </Typography>
          <Typography variant="caption" color={COLOR.TENUE} sx={{ display: 'block', lineHeight: 1.2 }}>
            {grupo.avisos.length} {grupo.avisos.length === 1 ? 'aviso' : 'avisos'}
          </Typography>
        </Box>
        {sinLeer > 0 ? (
          <Box
            title={`${sinLeer} sin leer`}
            sx={{
              minWidth: 30, height: 26, px: 1, borderRadius: 13, bgcolor: COLOR.INFO, color: COLOR.BLANCO,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: '0.85rem', fontVariantNumeric: 'tabular-nums',
            }}
          >
            {sinLeer}
          </Box>
        ) : (
          <Typography variant="caption" fontWeight={700} color={COLOR.TENUE} whiteSpace="nowrap">
            Al día
          </Typography>
        )}
        {abierta ? <ExpandLessIcon sx={{ color: COLOR.TENUE }} /> : <ExpandMoreIcon sx={{ color: COLOR.TENUE }} />}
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
        <Typography variant="subtitle1" fontWeight={800} color={COLOR.TINTA} letterSpacing="-0.01em" sx={{ flexGrow: 1, minWidth: 0 }} noWrap>
          {familia.nombre}
        </Typography>
        <Chip
          label={familia.sinLeer > 0 ? `${familia.sinLeer} sin leer` : 'Todo leído'}
          size="small"
          sx={{
            fontWeight: 700, fontSize: '0.7rem', flexShrink: 0,
            bgcolor: familia.sinLeer > 0 ? COLOR.INFO_FONDO : COLOR.RELLENO,
            color: familia.sinLeer > 0 ? COLOR.INFO : COLOR.APAGADO,
          }}
        />
      </Stack>
      <Stack divider={<Divider sx={{ borderColor: COLOR.RELLENO }} />} sx={{ mx: -1 }}>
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
  const avisos = useAvisosPublicados((e) => e.avisos);
  const abrir = useAvisosPublicados((e) => e.abrir);

  const familias = useMemo(() => agruparAvisosPorFamilia(avisos), [avisos]);
  const sinLeer = familias.reduce((suma, f) => suma + f.sinLeer, 0);

  const encabezado = (
    <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ px: 0.5, mb: -0.5 }}>
      <Typography variant="overline" sx={SECTION_LABEL_SX}>Notificaciones</Typography>
      {sinLeer > 0 && (
        <Typography variant="caption" fontWeight={700} color={COLOR.INFO}>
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
          <Box sx={{ ...ICON_BOX_SX, width: 52, height: 52, bgcolor: COLOR.RELLENO, color: COLOR.TENUE, mb: 1.5 }}>
            <NotificationsNoneIcon />
          </Box>
          <Typography fontWeight={800} color={COLOR.TINTA}>No tienes notificaciones</Typography>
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

const PanelIndicadores = () => (
  <Box sx={{ ...COLUMNA_SX, ...ESCALONADO_SX, position: { lg: 'sticky' }, top: { lg: 16 } }}>
    <Box sx={{ px: 0.5, mb: -0.5 }}>
      <Typography variant="overline" sx={SECTION_LABEL_SX}>Indicadores</Typography>
    </Box>
    <Paper
      elevation={0}
      sx={{ ...CARD_SX, alignItems: 'center', textAlign: 'center', py: 6, borderStyle: 'dashed', bgcolor: COLOR.CABECERA }}
    >
      <Box sx={{ ...ICON_BOX_SX, width: 52, height: 52, bgcolor: COLOR.RELLENO, color: COLOR.TENUE, mb: 1.5 }}>
        <InsightsOutlinedIcon />
      </Box>
      <Typography fontWeight={800} color={COLOR.TINTA}>Próximamente</Typography>
      <Typography sx={{ ...BODY_SX, mt: 0.5 }}>
        Aquí verás los indicadores principales de la operación.
      </Typography>
    </Paper>
  </Box>
);

const CardHeader = ({ icon, accent, tint, eyebrow, title }) => (
  <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5 }}>
    <Box sx={{ ...ICON_BOX_SX, bgcolor: tint, color: accent }}>{icon}</Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="overline" sx={SECTION_LABEL_SX}>{eyebrow}</Typography>
      <Typography variant="h6" fontWeight={800} color={COLOR.TINTA} letterSpacing="-0.02em" sx={{ lineHeight: 1.2 }}>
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
        sx={{ mt: 1.5, color: COLOR.TENUE, fontWeight: 700, fontSize: '0.78rem', transition: 'color 0.15s, gap 0.15s' }}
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
      <Typography variant="h5" fontWeight={800} color={COLOR.TINTA} letterSpacing="-0.02em" sx={{ lineHeight: 1.2 }}>
        {title}
      </Typography>
    </Box>
    <IconButton onClick={onClose} sx={{ color: COLOR.TENUE, mt: -0.5, mr: -1 }}>
      <CloseIcon />
    </IconButton>
  </Stack>
);

const POLITICAS = [
  { clave: 'general', icon: <MenuBookOutlinedIcon />, accent: TINTE.INDIGO.texto, tint: TINTE.INDIGO.fondo },
  { clave: 'calidad', icon: <FactCheckOutlinedIcon />, accent: TINTE.AMBAR.texto, tint: '#fef3c7' },
  { clave: 'seguridad', icon: <NoCrashOutlinedIcon />, accent: TINTE.TEAL.texto, tint: TINTE.TEAL.fondo },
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
    {['es', 'en'].map((clave) => {
      const activo = idioma === clave;
      return (
        <ButtonBase
          key={clave}
          onClick={() => !activo && onChange(clave)}
          aria-pressed={activo}
          sx={{
            color: activo ? COLOR.TINTA : 'rgba(226,232,240,0.7)', bgcolor: activo ? COLOR.BLANCO : 'transparent',
            fontWeight: 700, fontSize: '0.72rem', px: 1.1, py: 0.4, borderRadius: '6px',
            transition: 'background-color .25s, color .25s',
            '&:hover': { bgcolor: activo ? COLOR.BLANCO : 'rgba(255,255,255,0.12)' },
          }}
        >
          {clave.toUpperCase()}
        </ButtonBase>
      );
    })}
  </Stack>
);

/**
 * La pantalla de Inicio: el resumen de avisos por familia y, a un clic, quiénes
 * somos (misión, visión, valores y políticas) en español o inglés.
 *
 * Los avisos no se piden aquí: los publica la campana (`useAvisosPublicados`),
 * que es quien consulta y sondea. Viene de `Welcome.jsx` de main 1.6.6, con los
 * avisos agrupados por familia como en el Administrador de notificaciones.
 *
 * @returns {object} La pantalla renderizada.
 */
export const InicioPage = () => {
  const [verPoliticas, setVerPoliticas] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [idioma, setIdioma] = useState(leerIdioma);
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
    <Box>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3, lg: 4 }, mb: { xs: 2, lg: 2.5 }, borderRadius: 3,
          position: 'relative', overflow: 'hidden',
          background: `linear-gradient(120deg, ${COLOR.TINTA} 0%, ${COLOR.TINTA_CLARA} 55%, ${COLOR.TEXTO} 100%)`,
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
              sx={{ color: COLOR.BLANCO, mt: 0.75, fontSize: { xs: '1.45rem', sm: '1.65rem', lg: '1.9rem' } }}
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
              flexShrink: 0, bgcolor: COLOR.BLANCO, color: COLOR.TINTA, fontWeight: 700,
              textTransform: 'none', borderRadius: 2, px: 2.5, py: 1.1, boxShadow: 'none',
              transition: `background-color .25s, box-shadow .25s ${SUAVE}`,
              '&:hover': { bgcolor: COLOR.BORDE, boxShadow: '0 6px 16px rgba(0,0,0,0.25)' },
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

      <Box key={verPoliticas ? 'politicas' : 'avisos'} sx={desvanecer}>
        {!verPoliticas ? (
          <Box sx={AREA_AVISOS_SX}>
            <ResumenAvisos />
            <PanelIndicadores />
          </Box>
        ) : (
          <Box sx={{ ...MOSAIC_SX, ...ESCALONADO_SX }}>

            <Paper elevation={0} sx={CARD_SX}>
              <CardHeader icon={<RouteOutlinedIcon />} accent={TINTE.INDIGO.texto} tint={TINTE.INDIGO.fondo} eyebrow={t.mision.eyebrow} title={t.mision.titulo} />
              <Typography sx={BODY_SX}>{t.mision.texto}</Typography>
            </Paper>

            <Paper elevation={0} sx={CARD_SX}>
              <CardHeader icon={<SignpostOutlinedIcon />} accent={TINTE.TEAL.texto} tint={TINTE.TEAL.fondo} eyebrow={t.vision.eyebrow} title={t.vision.titulo} />
              <Typography sx={BODY_SX}>{t.vision.texto}</Typography>
            </Paper>

            <Paper elevation={0} sx={CARD_SX}>
              <CardHeader icon={<FoundationOutlinedIcon />} accent={TINTE.AMBAR.texto} tint="#fef3c7" eyebrow={t.valores.eyebrow} title={t.valores.titulo} />
              <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mb: 1.5 }}>
                {t.valores.lista.map((valor) => (
                  <Chip
                    key={valor}
                    label={valor}
                    size="small"
                    sx={{
                      fontWeight: 700, fontSize: '0.72rem', bgcolor: COLOR.RELLENO,
                      color: COLOR.TEXTO, border: `1px solid ${COLOR.BORDE}`,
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
            <Divider sx={{ borderColor: COLOR.RELLENO, mb: 2.5 }} />

            <Stack spacing={2.5}>
              {textoDialogo.parrafos.map((p) => (
                <Typography key={p.slice(0, 24)} sx={PARRAFO_DIALOGO_SX}>{p}</Typography>
              ))}
            </Stack>

            {textoDialogo.anexo && (
              <Box sx={{ mt: 3.5, p: 3, borderRadius: 2, bgcolor: COLOR.CABECERA, border: `1px solid ${COLOR.BORDE}` }}>
                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                  <Box sx={{ ...ICON_BOX_SX, bgcolor: TINTE.TEAL.fondo, color: TINTE.TEAL.texto }}>
                    <TireRepairOutlinedIcon />
                  </Box>
                  <Box>
                    <Typography variant="overline" sx={SECTION_LABEL_SX}>{textoDialogo.anexo.eyebrow}</Typography>
                    <Typography variant="subtitle1" fontWeight={700} color={COLOR.TINTA} sx={{ lineHeight: 1.2 }}>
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
