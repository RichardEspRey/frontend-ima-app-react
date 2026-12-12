import { Box, Chip, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
  ESTADO_MES_KPI as ESTADO_MES, SENTIDO_KPI as SENTIDO, formatoValorKpi as formatoValor, mesCorto, mesLargo, resumenKpi, textoMeta,
} from '../../../entities/kpi';
import { COLOR } from '../../../shared/ui';

const COLORES = {
  [ESTADO_MES.CUMPLE]: { barra: '#22c55e', texto: COLOR.EXITO, fondo: COLOR.EXITO_FONDO, etiqueta: 'Meta cumplida' },
  [ESTADO_MES.FALLA]: { barra: '#ef4444', texto: COLOR.PELIGRO, fondo: COLOR.PELIGRO_FONDO, etiqueta: 'Meta no cumplida' },
  [ESTADO_MES.EN_CURSO]: { barra: '#93c5fd', texto: COLOR.INFO, fondo: COLOR.INFO_FONDO, etiqueta: 'Mes en curso' },
  [ESTADO_MES.SIN_META]: { barra: COLOR.BORDE_FUERTE, texto: COLOR.APAGADO, fondo: COLOR.RELLENO, etiqueta: 'Sin meta' },
};

const ALTO_GRAFICA = 96;

const Barras = ({ kpi, meses }) => {
  const tope = Math.max(...meses.map((m) => Number(m.valor) || 0), Number(kpi.meta) || 0, 1);
  const altoMeta = kpi.meta === null || kpi.meta === undefined ? null : (Number(kpi.meta) / tope) * ALTO_GRAFICA;

  return (
    <Box>
      <Box sx={{ position: 'relative', height: ALTO_GRAFICA, display: 'flex', alignItems: 'flex-end', gap: '4px' }}>
        {altoMeta !== null && (
          <Box
            sx={{
              position: 'absolute', left: 0, right: 0, bottom: altoMeta, borderTop: `1.5px dashed ${COLOR.TEXTO_SUAVE}`,
              opacity: 0.55, pointerEvents: 'none', zIndex: 1,
            }}
          />
        )}
        {meses.map((m) => {
          const color = COLORES[m.estado];
          const alto = Math.max(((Number(m.valor) || 0) / tope) * ALTO_GRAFICA, m.valor > 0 ? 3 : 1);
          return (
            <Tooltip
              key={m.mes}
              arrow
              title={
                <Box sx={{ p: 0.25 }}>
                  <Typography variant="caption" fontWeight={800} sx={{ display: 'block', textTransform: 'capitalize' }}>
                    {mesLargo(m.mes)}
                  </Typography>
                  <Typography variant="caption" sx={{ display: 'block' }}>
                    {formatoValor(m.valor, kpi.decimales)} {kpi.unidad} · {color.etiqueta}
                  </Typography>
                </Box>
              }
            >
              <Box
                sx={{
                  flex: 1, height: alto, borderRadius: '4px 4px 1px 1px', bgcolor: color.barra,
                  opacity: m.enCurso ? 0.85 : 1, transition: 'height 0.4s ease',
                  backgroundImage: m.enCurso
                    ? 'repeating-linear-gradient(135deg, rgba(255,255,255,0.35) 0 4px, transparent 4px 8px)'
                    : 'none',
                  '&:hover': { filter: 'brightness(0.92)' },
                }}
              />
            </Tooltip>
          );
        })}
      </Box>
      <Box sx={{ display: 'flex', gap: '4px', mt: 0.5 }}>
        {meses.map((m, i) => (
          <Typography
            key={m.mes}
            variant="caption"
            color={m.enCurso ? COLOR.TINTA : COLOR.TENUE}
            fontWeight={m.enCurso ? 800 : 600}
            sx={{ flex: 1, textAlign: 'center', fontSize: '0.62rem', lineHeight: 1.2, visibility: i % 2 === meses.length % 2 ? 'hidden' : 'visible' }}
          >
            {mesCorto(m.mes).split(' ')[0]}
          </Typography>
        ))}
      </Box>
    </Box>
  );
};

/**
 * Un KPI: el mes en curso en grande, el último mes cerrado y 12 barras de color
 * según la meta, con la meta como línea punteada.
 *
 * @param {object} props Propiedades.
 * @param {object} props.kpi El KPI como lo devuelve `kpis.php`.
 * @param {Function} [props.onEditar] Si llega, muestra el lápiz para cambiar la meta.
 * @returns {object} La tarjeta.
 */
export function TarjetaKpi({ kpi, onEditar }) {
  const { meses, actual, anterior, cumplidos, evaluados } = resumenKpi(kpi);
  const colorActual = COLORES[actual?.estado ?? ESTADO_MES.SIN_META];
  const colorAnterior = anterior ? COLORES[anterior.estado] : null;

  return (
    <Paper elevation={0} sx={{ p: { xs: 2, lg: 2.5 }, borderRadius: 2, border: `1px solid ${COLOR.BORDE}` }}>
      <Stack direction="row" alignItems="flex-start" spacing={1} sx={{ mb: 1.5 }}>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={800} color={COLOR.TINTA} letterSpacing="-0.01em" noWrap>
            {kpi.nombre}
          </Typography>
          <Typography variant="caption" color={COLOR.TENUE} fontWeight={600}>
            {textoMeta(kpi)}
            {kpi.sentido === SENTIDO.TOPE ? ' · menos es mejor' : ''}
          </Typography>
        </Box>
        {onEditar && (
          <Tooltip title="Cambiar meta">
            <IconButton size="small" onClick={() => onEditar(kpi)} sx={{ color: COLOR.TENUE, mt: -0.25 }}>
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {actual && (
        <Stack direction="row" alignItems="flex-end" spacing={2} sx={{ mb: 2 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="overline" sx={{ color: COLOR.TENUE, fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.64rem', display: 'block', lineHeight: 1.4, textTransform: 'uppercase' }}>
              {mesLargo(actual.mes)}
            </Typography>
            <Stack direction="row" alignItems="baseline" spacing={0.75}>
              <Typography sx={{ fontSize: '2rem', fontWeight: 800, color: colorActual.texto, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                {formatoValor(actual.valor, kpi.decimales)}
              </Typography>
              <Typography variant="body2" color={COLOR.APAGADO} fontWeight={600}>{kpi.unidad}</Typography>
            </Stack>
          </Box>
          <Box sx={{ flexGrow: 1 }} />
          <Stack alignItems="flex-end" spacing={0.5}>
            <Chip
              size="small"
              label={colorActual.etiqueta}
              sx={{ fontWeight: 700, fontSize: '0.68rem', bgcolor: colorActual.fondo, color: colorActual.texto }}
            />
            {anterior && (
              <Typography variant="caption" color={COLOR.APAGADO} whiteSpace="nowrap">
                {mesCorto(anterior.mes)}:{' '}
                <Box component="span" sx={{ fontWeight: 800, color: colorAnterior.texto }}>
                  {formatoValor(anterior.valor, kpi.decimales)}
                </Box>
              </Typography>
            )}
          </Stack>
        </Stack>
      )}

      <Barras kpi={kpi} meses={meses} />

      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.25 }}>
        <Typography variant="caption" color={COLOR.APAGADO}>
          {evaluados > 0 ? (
            <>
              <Box component="span" sx={{ fontWeight: 800, color: COLOR.TINTA }}>{cumplidos} de {evaluados}</Box> meses con la meta cumplida
            </>
          ) : 'Captura una meta para ver qué meses la cumplieron'}
        </Typography>
        {kpi.sin_fecha > 0 && (
          <Tooltip title={`Viajes completados sin fecha de ${kpi.base_fecha === 'salida' ? 'salida' : 'regreso'}: no entran en ningún mes.`}>
            <Typography variant="caption" color={COLOR.AVISO} fontWeight={700} sx={{ cursor: 'help', whiteSpace: 'nowrap', ml: 1 }}>
              {kpi.sin_fecha} sin fecha
            </Typography>
          </Tooltip>
        )}
      </Stack>
    </Paper>
  );
}

