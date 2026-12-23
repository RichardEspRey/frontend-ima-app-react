import { cva } from 'class-variance-authority';
import { enlaceExterno } from '../../security';
import { cn } from '../clases';

const estilosInsignia = cva(
  'inline-flex h-[22px] w-fit shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-semibold whitespace-nowrap [&_svg]:size-[13px] [&_svg]:shrink-0',
  {
    variants: {
      tono: {
        neutro: 'border-line bg-surface-3 text-fg-2',
        contorno: 'border-line-strong bg-surface text-fg-muted',
        marca: 'border-transparent bg-accion-suave text-marca-texto',
        exito: 'border-transparent bg-(--estatus-completed-suave) text-(--estatus-completed-texto)',
        aviso: 'border-transparent bg-(--estatus-in-transit-suave) text-(--estatus-in-transit-texto)',
        error: 'border-transparent bg-(--estatus-cancelled-suave) text-(--estatus-cancelled-texto)',
      },
    },
    defaultVariants: { tono: 'neutro' },
  }
);

/**
 * Una etiqueta pequeña de estado. Con `href` es un enlace, y pasa por
 * `enlaceExterno`; con `onClick`, un botón.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.className] Clases adicionales.
 * @param {string} [props.tono] Tono de la insignia.
 * @param {string} [props.href] Dirección, si navega.
 * @param {Function} [props.onClick] Qué hace al pulsarse, si es un botón.
 * @returns {object} La pieza.
 */
export const Insignia = ({ className, tono, href, onClick, ...props }) => {
  const clases = cn(
    estilosInsignia({ tono }),
    (href || onClick) && 'cursor-pointer transition-colors duration-150 hover:border-current focus-visible:ring-[3px] focus-visible:ring-anillo',
    className
  );
  if (href) return <a data-slot="badge" {...enlaceExterno(href)} className={clases} {...props} />;
  if (onClick) return <button type="button" data-slot="badge" onClick={onClick} className={clases} {...props} />;
  return <span data-slot="badge" className={clases} {...props} />;
};
