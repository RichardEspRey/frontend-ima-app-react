import { DropdownMenu } from 'radix-ui';
import { conservarFoco } from '@/utils/foco';
import { cn } from '@/lib/utils';

export const Menu = DropdownMenu.Root;

export const MenuDisparador = ({ children }) => <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>;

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

export const MenuGrupo = DropdownMenu.RadioGroup;

export const MenuSeparador = () => <DropdownMenu.Separator className="mx-1 my-1 h-px bg-line" />;
