import { Tooltip } from '@/components/ui/piezas';
import { StarRounded as StarRoundedIcon } from '../ui/iconos';
import { formatoCalificacion, nivelCalificacion, BASE_CALIFICACION } from '../../utils/encuestas';
import { cn } from '@/lib/utils';

const COLORES = {
  excelente: 'var(--estatus-completed)',
  bien: 'var(--estatus-completed)',
  regular: 'var(--estatus-in-transit)',
  mal: 'var(--estatus-cancelled)',
  sin: 'var(--fg-faint)',
};

const CalificacionChip = ({ calificacion, evaluaciones, base = BASE_CALIFICACION, onClick }) => {
  const hay = calificacion !== null && calificacion !== undefined;
  const clicable = Boolean(onClick) && hay;
  const Pieza = clicable ? 'button' : 'span';

  const nota = (
    <Pieza
      type={clicable ? 'button' : undefined}
      onClick={clicable ? onClick : undefined}
      className={cn(
        'inline-flex items-center gap-1.5 font-medium whitespace-nowrap tabular-nums',
        hay ? 'text-fg' : 'text-fg-muted',
        clicable && 'cursor-pointer underline-offset-4 hover:underline'
      )}
    >
      <StarRoundedIcon sx={{ color: COLORES[nivelCalificacion(calificacion, base)], fontSize: 18 }} />
      {hay ? formatoCalificacion(calificacion) : 'Sin calificar'}
      {hay && Boolean(evaluaciones) && <span className="font-normal text-fg-muted">({evaluaciones})</span>}
    </Pieza>
  );

  if (!clicable) return nota;
  return <Tooltip arrow title={`Calificación sobre ${base}${evaluaciones ? ` · últimas ${evaluaciones} evaluaciones` : ''}. Clic para ver el detalle.`}>{nota}</Tooltip>;
};

export default CalificacionChip;
