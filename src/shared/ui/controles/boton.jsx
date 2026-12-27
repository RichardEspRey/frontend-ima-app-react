import { cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '../clases';
import { ContenidoBoton } from '../palomita';

const estilosBoton = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border font-semibold whitespace-nowrap select-none',
    'transition-[background-color,border-color,color,box-shadow] duration-150',
    'focus-visible:ring-[3px] focus-visible:ring-anillo focus-visible:border-marca-texto',
    'disabled:cursor-not-allowed disabled:shadow-none aria-busy:cursor-progress',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primario: 'border-transparent bg-accion text-white hover:bg-accion-hover active:bg-accion-activa not-aria-busy:disabled:bg-surface-4 not-aria-busy:disabled:text-fg-faint',
        contorno: 'border-line-strong bg-surface text-fg-2 shadow-1 hover:bg-surface-3 hover:text-fg active:bg-surface-4 not-aria-busy:disabled:border-line not-aria-busy:disabled:bg-transparent not-aria-busy:disabled:text-fg-faint',
        discreto: 'border-transparent text-fg-muted hover:bg-surface-3 hover:text-fg active:bg-surface-4 data-[state=open]:bg-surface-3 data-[state=open]:text-fg not-aria-busy:disabled:bg-transparent not-aria-busy:disabled:text-fg-faint',
        exito: 'border-transparent bg-[#16803c] text-white hover:bg-[#12692f] active:bg-[#0f5627] not-aria-busy:disabled:bg-surface-4 not-aria-busy:disabled:text-fg-faint',
        peligro: 'border-line-strong bg-surface text-(--red-700) shadow-1 hover:border-(--red-200) hover:bg-(--red-50) active:bg-(--red-100) not-aria-busy:disabled:text-fg-faint',
      },
      size: {
        sm: 'h-8 px-3 text-xs [&_svg]:size-[15px]',
        md: 'h-9 px-4 text-sm [&_svg]:size-[17px]',
        lg: 'h-11 px-5 text-base [&_svg]:size-[18px]',
        'icono-sm': 'size-8 [&_svg]:size-[17px]',
        icono: 'size-9 [&_svg]:size-[19px]',
      },
    },
    defaultVariants: { variant: 'primario', size: 'md' },
  }
);

/**
 * El botón de las pantallas rediseñadas, con todos sus estados.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.className] Clases adicionales.
 * @param {string} [props.variant] Variante visual.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {boolean} [props.asChild] Si el hijo toma el aspecto en vez de un botón.
 * @param {boolean} [props.cargando] Si está trabajando.
 * @param {string} [props.textoCargando] Lo que oye un lector de pantalla mientras carga.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Boton = ({ className, variant, size, asChild = false, cargando = false, textoCargando, disabled, children, ...props }) => {
  const clases = cn(estilosBoton({ variant, size }), className);
  if (asChild) return <Slot.Root data-slot="button" className={clases} {...props}>{children}</Slot.Root>;
  return (
    <button data-slot="button" type="button" className={clases} disabled={disabled || cargando} aria-busy={cargando || undefined} {...props}>
      <ContenidoBoton cargando={cargando} texto={textoCargando}>{children}</ContenidoBoton>
    </button>
  );
};
