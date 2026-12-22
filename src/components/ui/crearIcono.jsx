import { cn } from '@/lib/utils';
import { claseSx, color as colorTema } from './piezas/estilo';

export const crearIcono = (Phosphor, weight = 'regular') => {
  const Icono = ({ color, fontSize = 'medium', sx, className, titleAccess, htmlColor, style, ...props }) => (
    <Phosphor
      weight={weight}
      aria-hidden={titleAccess ? undefined : true}
      aria-label={titleAccess}
      className={cn('ImaSvgIcon-root', `letra-${fontSize}`, className, claseSx(sx))}
      style={{ ...(color && color !== 'inherit' && { color: colorTema(color) }), ...(htmlColor && { color: htmlColor }), ...style }}
      {...props}
    />
  );
  return Icono;
};
