import { cva } from 'class-variance-authority';
import { CircleNotchIcon } from '@phosphor-icons/react/dist/csr/CircleNotch';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

const estilosBoton = cva(
  [
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border font-semibold whitespace-nowrap select-none',
    'transition-[background-color,border-color,color,box-shadow] duration-150',
    'focus-visible:ring-[3px] focus-visible:ring-anillo focus-visible:border-marca-texto',
    'disabled:cursor-not-allowed disabled:shadow-none aria-busy:cursor-progress',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primario: 'border-transparent bg-accion text-white hover:bg-accion-hover active:bg-accion-activa disabled:bg-surface-4 disabled:text-fg-faint',
        contorno: 'border-line-strong bg-surface text-fg-2 shadow-1 hover:bg-surface-3 hover:text-fg active:bg-surface-4 disabled:border-line disabled:bg-transparent disabled:text-fg-faint',
        discreto: 'border-transparent text-fg-muted hover:bg-surface-3 hover:text-fg active:bg-surface-4 data-[state=open]:bg-surface-3 data-[state=open]:text-fg disabled:bg-transparent disabled:text-fg-faint',
        exito: 'border-transparent bg-[#16803c] text-white hover:bg-[#12692f] active:bg-[#0f5627] disabled:bg-surface-4 disabled:text-fg-faint',
        peligro: 'border-line-strong bg-surface text-(--red-700) shadow-1 hover:border-(--red-200) hover:bg-(--red-50) active:bg-(--red-100) disabled:text-fg-faint',
      },
      size: {
        sm: 'h-[30px] px-2.5 text-xs [&_svg]:size-[15px]',
        md: 'h-9 px-3.5 text-sm [&_svg]:size-[17px]',
        lg: 'h-11 px-5 text-base [&_svg]:size-[18px]',
        'icono-sm': 'size-[30px] [&_svg]:size-[17px]',
        icono: 'size-9 [&_svg]:size-[19px]',
      },
    },
    defaultVariants: { variant: 'primario', size: 'md' },
  }
);

export const Button = ({ className, variant, size, asChild = false, cargando = false, disabled, children, ...props }) => {
  const clases = cn(estilosBoton({ variant, size }), className);
  if (asChild) return <Slot.Root data-slot="button" className={clases} {...props}>{children}</Slot.Root>;
  return (
    <button data-slot="button" type="button" className={clases} disabled={disabled || cargando} aria-busy={cargando || undefined} {...props}>
      {cargando && <CircleNotchIcon className="animate-spin" />}
      {children}
    </button>
  );
};
