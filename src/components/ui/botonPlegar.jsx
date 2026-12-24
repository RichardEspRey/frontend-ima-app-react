import { cn } from '@/lib/utils';
import { IconButton } from './piezas';
import { ExpandMore as ExpandMoreIcon } from './iconos';

export const BotonPlegar = ({ abierta, onClick, que }) => (
  <IconButton size="small" aria-expanded={abierta} aria-label={`${abierta ? 'Plegar' : 'Abrir'} ${que}`} title={abierta ? 'Plegar' : 'Abrir'} onClick={onClick}>
    <ExpandMoreIcon fontSize="small" className={cn('transition-transform duration-200', !abierta && '-rotate-90')} />
  </IconButton>
);

export const RutaDeEtapa = ({ etapa }) => {
  const ruta = [etapa.origin, etapa.destination].filter(Boolean).join(' → ');
  return ruta ? <span className="truncate text-sm text-fg-muted">{ruta}</span> : null;
};
