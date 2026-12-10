import { Chip, Tooltip } from '@mui/material';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import { formatoCalificacion, nivelCalificacion, BASE_CALIFICACION } from '../../utils/encuestas';

const COLORES = {
  excelente: { bg: '#f0fdf4', fg: '#15803d', borde: '#bbf7d0' },
  bien: { bg: '#f7fee7', fg: '#4d7c0f', borde: '#d9f99d' },
  regular: { bg: '#fefce8', fg: '#a16207', borde: '#fde68a' },
  mal: { bg: '#fef2f2', fg: '#b91c1c', borde: '#fecaca' },
  sin: { bg: '#f8fafc', fg: '#94a3b8', borde: '#e2e8f0' },
};

const CalificacionChip = ({ calificacion, evaluaciones, base = BASE_CALIFICACION, onClick }) => {
  const c = COLORES[nivelCalificacion(calificacion, base)];
  const hay = calificacion !== null && calificacion !== undefined;
  const clicable = Boolean(onClick) && hay;

  const chip = (
    <Chip
      size="small"
      icon={<StarRoundedIcon sx={{ color: `${c.fg} !important`, fontSize: 18 }} />}
      label={hay ? `${formatoCalificacion(calificacion)}${evaluaciones ? ` (${evaluaciones})` : ''}` : 'Sin calificar'}
      onClick={clicable ? onClick : undefined}
      sx={{
        bgcolor: c.bg, color: c.fg, border: `1px solid ${c.borde}`, fontWeight: 700, fontVariantNumeric: 'tabular-nums',
        cursor: clicable ? 'pointer' : 'default',
        '&:hover': clicable ? { filter: 'brightness(0.96)' } : undefined,
      }}
    />
  );

  if (!clicable) return chip;
  return <Tooltip arrow title={`Calificación sobre ${base}${evaluaciones ? ` · últimas ${evaluaciones} evaluaciones` : ''}. Clic para ver el detalle.`}>{chip}</Tooltip>;
};

export default CalificacionChip;
