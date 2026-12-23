import { DropdownMenu } from 'radix-ui';
import { conservarFoco } from '../../lib/foco';
import { cn } from '../clases';

/**
 * Un menú que aparece junto a otro elemento.
 *
 * @readonly
 */
export const Menu = DropdownMenu.Root;

/**
 * El botón que abre un Menu.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const MenuDisparador = ({ children }) => <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>;

/**
 * El panel de un Menu.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.className] Clases adicionales.
 * @param {string} [props.align] Alineación.
 * @returns {object} La pieza.
 */
export const MenuContenido = ({ className, align = 'end', ...props }) => (
  <DropdownMenu.Portal>
    <DropdownMenu.Content
      data-slot="menu"
      onCloseAutoFocus={conservarFoco}
      align={align}
      sideOffset={6}
      className={cn(
        'z-[1300] min-w-52 origin-(--radix-dropdown-menu-content-transform-origin) rounded-lg border bg-surface p-1 text-sm text-fg-2 shadow-2 outline-none',
        'panel-suave',
        className
      )}
      {...props}
    />
  </DropdownMenu.Portal>
);

/**
 * Una acción del menú.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.className] Clases adicionales.
 * @param {Function} [props.icono] Componente del icono.
 * @param {boolean} [props.peligro] Si es una acción delicada.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const MenuOpcion = ({ className, icono: Icono, peligro = false, children, ...props }) => (
  <DropdownMenu.Item
    data-slot="menu-item"
    className={cn(
      'flex h-9 cursor-pointer items-center gap-2 rounded-md px-3 font-medium outline-none select-none',
      'data-[highlighted]:bg-surface-3 data-[highlighted]:text-fg data-[disabled]:cursor-not-allowed data-[disabled]:text-fg-faint',
      peligro && 'text-(--red-700) data-[highlighted]:bg-(--red-50) data-[highlighted]:text-(--red-700)',
      className
    )}
    {...props}
  >
    {Icono && <Icono className={cn('size-[17px] shrink-0', !peligro && 'text-fg-subtle')} />}
    {children}
  </DropdownMenu.Item>
);

/**
 * Una opción del menú que se queda marcada.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {Function} [props.icono] Componente del icono.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const MenuOpcionMarcable = ({ icono: Icono, children, ...props }) => (
  <DropdownMenu.RadioItem
    data-slot="menu-item"
    className="flex h-9 cursor-pointer items-center gap-2 rounded-md px-3 font-medium outline-none select-none data-[highlighted]:bg-surface-3 data-[highlighted]:text-fg data-[state=checked]:bg-accion-suave data-[state=checked]:text-marca-texto"
    {...props}
  >
    {Icono && <Icono className="size-[17px] shrink-0" />}
    {children}
  </DropdownMenu.RadioItem>
);

/**
 * Agrupa opciones de las que solo una queda marcada.
 *
 * @readonly
 */
export const MenuGrupo = DropdownMenu.RadioGroup;

/**
 * La línea entre grupos del menú.
 *
 * @returns {object} La pieza.
 */
export const MenuSeparador = () => <DropdownMenu.Separator className="mx-1 my-1 h-px bg-line" />;
