import { Fragment } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut';
import { UserIcon } from '@phosphor-icons/react/dist/csr/User';
import { useAuthStore } from '../../entities/session';
import { iniciales, nombreDeRol } from '../../entities/user';
import { CampanaNotificaciones } from '../../features/notifications';
import { ErrorBoundary } from '../../shared/ui/ErrorBoundary';
import BuscadorPantallas from './BuscadorPantallas';
import { migasDe } from './migas';
import { SelectorTema } from '../../shared/ui';
import { cn } from '../../shared/ui/clases';
import { Menu, MenuContenido, MenuDisparador, MenuOpcion, MenuSeparador } from '../../shared/ui/controles/menu';

/**
 * La ruta de la pantalla: módulo y pantalla, con enlace a la anterior.
 *
 * @returns {object} La ruta.
 */
const Migas = () => {
  const { pathname } = useLocation();
  const migas = migasDe(pathname);

  return (
    <nav aria-label="Ubicación" className="flex min-w-0 items-center gap-1.5 text-sm">
      {migas.map((miga, i) => {
        const ultima = i === migas.length - 1;
        return (
          <Fragment key={miga.nombre}>
            {i > 0 && <CaretRightIcon className="size-3 shrink-0 text-fg-faint" />}
            {miga.ruta && !ultima ? (
              <Link
                to={miga.ruta}
                data-slot="miga"
                className="truncate rounded font-medium text-fg-subtle transition-colors hover:text-marca-texto focus-visible:ring-[3px] focus-visible:ring-anillo"
              >
                {miga.nombre}
              </Link>
            ) : (
              <span aria-current={ultima ? 'page' : undefined} className={cn('truncate', ultima ? 'font-semibold text-fg' : 'font-medium text-fg-subtle')}>
                {miga.nombre}
              </span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
};

/**
 * Las iniciales de la persona.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.nombre El nombre.
 * @param {string} props.className El tamaño.
 * @returns {object} El avatar.
 */
const Avatar = ({ nombre, className }) => (
  <span className={cn('flex shrink-0 items-center justify-center rounded-lg bg-accion-suave font-semibold text-marca-texto', className)}>
    {iniciales(nombre)}
  </span>
);

/**
 * Encabezado de la app: dónde se está, el modo claro u oscuro, la campana y el menú
 * de la cuenta.
 *
 * @returns {object} El encabezado.
 */
const Header = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const rol = nombreDeRol(user?.tipo_usuario);

  return (
    <header className="z-10 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4 lg:px-7">
      <Migas />

      <div className="flex shrink-0 items-center gap-1">
        <BuscadorPantallas />
        <SelectorTema />
        <ErrorBoundary oculto>
          <CampanaNotificaciones />
        </ErrorBoundary>
        <span className="mx-2 h-6 w-px bg-line" />

        <Menu>
          <MenuDisparador>
            <button
              type="button"
              data-slot="cuenta"
              aria-label="Abrir menú de la cuenta"
              className="group flex h-10 items-center gap-2.5 rounded-lg pr-2 pl-1 text-left transition-colors duration-150 hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-anillo data-[state=open]:bg-surface-3"
            >
              <Avatar nombre={user?.name} className="size-8 text-xs" />
              <span className="hidden flex-col sm:flex">
                <span className="text-sm leading-4 font-semibold text-fg">{user?.name || 'Cargando…'}</span>
                <span className="text-xs leading-4 text-fg-subtle">{rol}</span>
              </span>
              <CaretDownIcon className="size-3 text-fg-subtle transition-transform duration-200 group-data-[state=open]:rotate-180" />
            </button>
          </MenuDisparador>
          <MenuContenido className="w-64">
            <div className="flex items-center gap-3 px-2.5 py-2.5">
              <Avatar nombre={user?.name} className="size-10 text-base" />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-fg">{user?.name}</p>
                <p className="truncate text-xs text-fg-subtle">{user?.username || rol}</p>
              </div>
            </div>
            <MenuSeparador />
            <MenuOpcion icono={UserIcon} onSelect={() => navigate('/perfil')}>Ver mi perfil</MenuOpcion>
            <MenuOpcion icono={SignOutIcon} peligro onSelect={logout}>Cerrar sesión</MenuOpcion>
          </MenuContenido>
        </Menu>
      </div>
    </header>
  );
};

export default Header;
