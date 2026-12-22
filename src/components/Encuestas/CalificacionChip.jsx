import { Chip, Tooltip } from '@/components/ui/piezas';
import { StarRounded as StarRoundedIcon } from '../ui/iconos';
import { formatoCalificacion, nivelCalificacion, BASE_CALIFICACION } from '../../utils/encuestas';

const COLORES = {
  excelente: { bg: 'var(--green-50)', fg: 'var(--green-700)', borde: 'var(--green-200)' },
  bien: { bg: 'var(--lime-50)', fg: 'var(--lime-700)', borde: 'var(--lime-200)' },
  regular: { bg: 'var(--yellow-50)', fg: 'var(--yellow-700)', borde: 'var(--amber-200)' },
  mal: { bg: 'var(--red-50)', fg: 'var(--red-700)', borde: 'var(--red-200)' },
  sin: { bg: 'var(--surface-2)', fg: 'var(--fg-subtle)', borde: 'var(--line)' },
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
        bgcolor: c.bg, color: c.fg, border: `1px solid ${c.borde}`, fontWeight: 600, fontVariantNumeric: 'lining-nums',
        cursor: clicable ? 'pointer' : 'default',
        '&:hover': clicable ? { filter: 'brightness(0.96)' } : undefined,
      }}
    />
  );

  if (!clicable) return chip;
  return <Tooltip arrow title={`Calificación sobre ${base}${evaluaciones ? ` · últimas ${evaluaciones} evaluaciones` : ''}. Clic para ver el detalle.`}>{chip}</Tooltip>;
};

export default CalificacionChip;
