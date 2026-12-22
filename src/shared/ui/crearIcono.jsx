import { cn } from './clases';
import { claseSx, color as colorTema } from './piezas/estilo';

/**
 * Adapta un icono de Phosphor a las propiedades que usa la app.
 *
 * @param {Function} Phosphor Icono de Phosphor.
 * @param {string} [weight] Grosor del trazo.
 * @returns {Function} El componente del icono.
 */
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
