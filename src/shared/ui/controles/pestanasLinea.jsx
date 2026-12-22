import { Tabs } from 'radix-ui';
import { cn } from '../clases';

const LINEA = {
  lista: 'flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]',
  opcion: cn(
    'relative h-10 shrink-0 rounded-t-md px-3 text-sm font-semibold text-fg-muted transition-colors duration-150',
    'hover:text-fg focus-visible:ring-[3px] focus-visible:ring-anillo focus-visible:ring-inset',
    'after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-transparent after:transition-colors',
    'data-[state=active]:text-marca-texto data-[state=active]:after:bg-(--marca-texto)'
  ),
};

const COMPACTA = {
  lista: 'inline-flex h-9 w-fit items-center gap-0.5 rounded-md bg-surface-3 p-[3px]',
  opcion: cn(
    'inline-flex h-full shrink-0 items-center rounded px-3 text-sm font-semibold text-fg-muted transition-[background-color,color,box-shadow] duration-150',
    'hover:text-fg focus-visible:ring-[3px] focus-visible:ring-anillo',
    'data-[state=active]:bg-surface data-[state=active]:text-fg data-[state=active]:shadow-1'
  ),
};

/**
 * Pestañas con línea inferior, o en carril si es compacta.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {*} [props.valor] Valor actual.
 * @param {Function} [props.onCambio] Recibe el valor nuevo.
 * @param {Array.<object>} [props.opciones] Opciones a mostrar.
 * @param {string} [props.etiqueta] Nombre visible o para lectores de pantalla.
 * @param {string} [props.className] Clases adicionales.
 * @param {boolean} [props.compacta] Si usa la forma de carril.
 * @returns {object} La pieza.
 */
export const PestanasLinea = ({ valor, onCambio, opciones, etiqueta, className, compacta = false }) => {
  const estilo = compacta ? COMPACTA : LINEA;
  return (
    <Tabs.Root className={compacta ? 'flex' : undefined} value={String(valor)} onValueChange={(v) => onCambio(opciones.find((o) => String(o.id) === v)?.id)}>
      <Tabs.List aria-label={etiqueta} className={cn(estilo.lista, className)}>
        {opciones.map((o) => (
          <Tabs.Trigger key={o.id} value={String(o.id)} data-slot="tabs-trigger" className={estilo.opcion}>
            {o.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
};
