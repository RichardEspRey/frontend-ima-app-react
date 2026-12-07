import { Chip, Tooltip, Typography, Box } from '@mui/material';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import { formatoCalificacion, nivelCalificacion } from '../../utils/encuestas';

const COLORES = {
  excelente: { bg: '#f0fdf4', fg: '#15803d', borde: '#bbf7d0' },
  bien: { bg: '#f7fee7', fg: '#4d7c0f', borde: '#d9f99d' },
  regular: { bg: '#fefce8', fg: '#a16207', borde: '#fde68a' },
  mal: { bg: '#fef2f2', fg: '#b91c1c', borde: '#fecaca' },
  sin: { bg: '#f8fafc', fg: '#94a3b8', borde: '#e2e8f0' },
};

const CalificacionChip = ({ calificacion }) => {
  const nivel = nivelCalificacion(calificacion?.promedio);
  const c = COLORES[nivel];

  const chip = (
    <Chip
      size="small"
      icon={<StarRoundedIcon sx={{ color: `${c.fg} !important`, fontSize: 18 }} />}
      label={calificacion ? `${formatoCalificacion(calificacion.promedio)} (${calificacion.respuestas})` : 'Sin calificar'}
      sx={{ bgcolor: c.bg, color: c.fg, border: `1px solid ${c.borde}`, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
    />
  );

  if (!calificacion?.categorias?.length) return chip;

  return (
    <Tooltip
      arrow
      title={(
        <Box sx={{ py: 0.5 }}>
          {calificacion.categorias.map(cat => (
            <Typography key={cat.categoria} variant="caption" display="block">
              {cat.categoria}: <b>{formatoCalificacion(cat.promedio)}</b>
            </Typography>
          ))}
          <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.8 }}>
            {calificacion.respuestas} encuesta(s)
          </Typography>
        </Box>
      )}
    >
      {chip}
    </Tooltip>
  );
};

export default CalificacionChip;
