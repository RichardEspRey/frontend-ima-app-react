import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLineLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLineLeft';
import { ArrowLineRightIcon } from '@phosphor-icons/react/dist/csr/ArrowLineRight';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { ChartBarIcon } from '@phosphor-icons/react/dist/csr/ChartBar';
import { ChartLineUpIcon } from '@phosphor-icons/react/dist/csr/ChartLineUp';
import { ChatTextIcon } from '@phosphor-icons/react/dist/csr/ChatText';
import { ClockCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ClockCounterClockwise';
import { CurrencyDollarIcon } from '@phosphor-icons/react/dist/csr/CurrencyDollar';
import { DownloadSimpleIcon } from '@phosphor-icons/react/dist/csr/DownloadSimple';
import { FolderOpenIcon } from '@phosphor-icons/react/dist/csr/FolderOpen';
import { HouseIcon } from '@phosphor-icons/react/dist/csr/House';
import { ListIcon } from '@phosphor-icons/react/dist/csr/List';
import { MapTrifoldIcon } from '@phosphor-icons/react/dist/csr/MapTrifold';
import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt';
import { ShieldCheckIcon } from '@phosphor-icons/react/dist/csr/ShieldCheck';
import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut';
import { TruckIcon } from '@phosphor-icons/react/dist/csr/Truck';
import { UserGearIcon } from '@phosphor-icons/react/dist/csr/UserGear';
import { WrenchIcon } from '@phosphor-icons/react/dist/csr/Wrench';

import logo from '../../assets/images/logo_white.png';

import { botonDeActualizacion, ejecutarActualizacion, hayActualizacion, useActualizacion } from '../../shared/lib/actualizacion';
import { obtenerConteoDeVencimientos } from '../../entities/document';
import { useInspeccionesPorAtender } from '../../entities/maintenance-point';
import { useSesion } from '../../shared/auth';
import { useAuthStore } from '../../entities/session';
import {
    useSidebarStore,
    SIDEBAR_WIDTH_EXPANDED,
    SIDEBAR_WIDTH_COLLAPSED,
} from './useSidebarStore';
import { menuPara, rutaDeMenu } from './menuPermitido';
import { cn } from '../../shared/ui/clases';
import { Collapse } from '../../shared/ui/piezas';
import { pintarOnda } from '../../shared/ui/onda';
import { useDesborde } from '../../shared/ui/useDesborde';
import { sondear } from '../../shared/lib/sondeo';
import { Tooltip } from '../../shared/ui/controles/tooltip';

const iconMap = {
    'Inicio': HouseIcon,
    'Mapa': MapTrifoldIcon,
    'Reports': ChartBarIcon,
    'IMA Manager': FolderOpenIcon,
    'Gastos': ReceiptIcon,
    'Mantenimientos': WrenchIcon,
    'Viajes': TruckIcon,
    'Safety': ShieldCheckIcon,
    'Finanzas': CurrencyDollarIcon,
    'Encuestas': ChatTextIcon,
    'Bitácora': ClockCounterClockwiseIcon,
    'Gestor de KPIs': ChartLineUpIcon,
    'Gestor de accesos': UserGearIcon,
};

const FOCO = 'focus-visible:ring-2 focus-visible:ring-sidebar-marca focus-visible:ring-inset';
const RITMO = 'duration-[240ms] ease-[cubic-bezier(0.4,0,0.2,1)]';
const FILA = `relative flex w-full items-center overflow-hidden rounded-md text-sm font-medium transition-colors duration-150 ${FOCO}`;

/**
 * El texto de una opción. Mide siempre lo mismo y solo se desvanece: así el ícono no se
 * mueve de lugar mientras el menú cambia de ancho.
 *
 * @param {object} props Propiedades del componente.
 * @param {boolean} props.visible Si el menú está abierto.
 * @param {object} props.children El contenido.
 * @returns {object} El texto.
 */
const Etiqueta = ({ visible, children }) => (
    <span
        aria-hidden={!visible}
        className={cn('flex w-[172px] shrink-0 items-center gap-2 text-left transition-opacity', RITMO, !visible && 'pointer-events-none opacity-0')}
    >
        {children}
    </span>
);

const insigniasVisibles = (counts) =>
    (counts?.insignias ?? [
        { valor: counts?.red ?? 0, color: '#ef4444', titulo: 'Vencidos' },
        { valor: counts?.yellow ?? 0, color: '#f59e0b', titulo: 'Por vencer' },
    ]).filter((insignia) => insignia.valor > 0);

/**
 * Los contadores de una opción del menú, con su significado al pasar el ratón.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.counts Los contadores.
 * @returns {(object|null)} Los contadores visibles.
 */
const Insignias = ({ counts }) => {
    const insignias = insigniasVisibles(counts);
    if (insignias.length === 0) return null;
    return (
        <span className="ml-auto flex shrink-0 items-center gap-1">
            {insignias.map((insignia) => (
                <Tooltip key={insignia.titulo} texto={insignia.titulo} lado="right">
                    <span className="flex h-5 min-w-5 items-center justify-center gap-1 rounded-[5px] bg-sidebar-3 px-1.5 text-2xs font-semibold text-sidebar-fg-fuerte">
                        <span className="size-1.5 rounded-full" style={{ backgroundColor: insignia.color }} />
                        {insignia.valor}
                    </span>
                </Tooltip>
            ))}
        </span>
    );
};

/**
 * Los contadores de una sección cerrada en una sola insignia, con el desglose al
 * pasar el ratón. Dos insignias no dejaban sitio para el nombre.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.counts Los contadores.
 * @returns {(object|null)} La insignia.
 */
const InsigniaResumida = ({ counts }) => {
    const insignias = insigniasVisibles(counts);
    if (insignias.length < 2) return <Insignias counts={counts} />;
    const total = insignias.reduce((suma, insignia) => suma + insignia.valor, 0);
    return (
        <Tooltip texto={insignias.map((insignia) => `${insignia.titulo}: ${insignia.valor}`).join(' · ')} lado="right">
            <span className="ml-auto flex h-5 shrink-0 items-center gap-1 rounded-[5px] bg-sidebar-3 px-1.5 text-2xs font-semibold text-sidebar-fg-fuerte">
                <span className="flex gap-0.5">
                    {insignias.map((insignia) => <span key={insignia.titulo} className="size-1.5 rounded-full" style={{ backgroundColor: insignia.color }} />)}
                </span>
                {total}
            </span>
        </Tooltip>
    );
};

/**
 * El punto que resume los contadores con el menú en solo íconos.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.counts Los contadores.
 * @param {boolean} props.visible Si el menú está en solo íconos.
 * @returns {(object|null)} El punto.
 */
const PuntoAviso = ({ counts, visible }) => {
    const insignias = insigniasVisibles(counts);
    if (insignias.length === 0) return null;
    return (
        <span
            className={cn('absolute top-1.5 left-[25px] size-2 rounded-full ring-2 ring-sidebar transition-opacity', RITMO, !visible && 'opacity-0')}
            style={{ backgroundColor: insignias[0].color }}
        />
    );
};

/**
 * El menú lateral. Fijo muestra los nombres; en solo íconos se abre al acercar el
 * ratón, encima de la pantalla y sin empujarla. Solo quedan abiertas la sección de la
 * pantalla actual y una más.
 *
 * @returns {object} El menú.
 */
const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;
  const rutaActual = rutaDeMenu(currentPath);

  const { logout, userPermissions } = useAuthStore();
  const { mode, setMode } = useSidebarStore();
  const actualizacion = useActualizacion();
  const descargando = actualizacion.fase === 'descargando';
  const botonActualizar = botonDeActualizacion(actualizacion);
  const textoActualizar = actualizacion.fase === 'disponible' ? 'Actualizar' : botonActualizar.texto;
  const [isHovered, setIsHovered] = useState(false);
  
  const [seccionAbierta, setSeccionAbierta] = useState(null);
  const [actualCerrada, setActualCerrada] = useState(false);
  const lista = useDesborde({ vertical: true });
  const [notificaciones, setNotificaciones] = useState({});
  const [subnotificaciones, setSubnotificaciones] = useState({});

  const isPinnedExpanded = mode === 'expanded';
  const isVisuallyExpanded = isPinnedExpanded || isHovered;
  const railWidth = isPinnedExpanded ? SIDEBAR_WIDTH_EXPANDED : SIDEBAR_WIDTH_COLLAPSED;

  const { esTotal: isAdmin } = useSesion();
  const menuFiltrado = useMemo(() => menuPara({ esAdmin: isAdmin, permisos: userPermissions }), [isAdmin, userPermissions]);
  const seccionActual = menuFiltrado.find((item) => item.subItems?.some((sub) => sub.route === rutaActual))?.name ?? null;

  useEffect(() => {
    setSeccionAbierta(null);
    setActualCerrada(false);
  }, [currentPath]);

  const mostrarActual = useCallback(() => {
    const actual = lista.current?.querySelector('[aria-current="page"]');
    if (actual && !actual.closest('[inert]')) actual.scrollIntoView?.({ block: 'nearest' });
  }, [lista]);

  useEffect(() => {
    mostrarActual();
  }, [mostrarActual, rutaActual, seccionActual, seccionAbierta]);

  const fetchdocs = useCallback(async () => {
    try {
      const u = await obtenerConteoDeVencimientos();
      if (u) {
        setNotificaciones(prev => ({ 
            ...prev, 
            'IMA Manager': { red: parseInt(u.ima_vencidos||0) + parseInt(u.driver_vencidos||0) + parseInt(u.documentos_faltantes_truck||0) + parseInt(u.documentos_faltantes_trailer||0), yellow: parseInt(u.ima_por_vencer||0) + parseInt(u.driver_por_vencer||0) }
        }));
        setSubnotificaciones(prev => ({
          ...prev,
          'Documentos': { red: parseInt(u.ima_vencidos||0), yellow: parseInt(u.ima_por_vencer||0) },
          'Conductores': { red: parseInt(u.driver_vencidos||0), yellow: parseInt(u.driver_por_vencer||0) },
          'Camiones': { red: parseInt(u.documentos_faltantes_truck||0), yellow: 0 },
          'Cajas': { red: parseInt(u.documentos_faltantes_trailer||0), yellow: 0 },
        }));
      }
    } catch (error) { console.error(error); }
  }, []);

  const porAtender = useInspeccionesPorAtender({ refetchInterval: 300000 });

  useEffect(() => {
    const insignias = [
      { valor: porAtender.camion, color: '#3b82f6', titulo: 'Inspecciones de camión' },
      { valor: porAtender.caja, color: '#a855f7', titulo: 'Inspecciones de caja' },
    ];
    setNotificaciones(prev => ({ ...prev, 'Mantenimientos': { insignias } }));
    setSubnotificaciones(prev => ({ ...prev, 'Correctivos': { insignias } }));
  }, [porAtender.camion, porAtender.caja]);

  useEffect(() => {
    return sondear(fetchdocs, { visibleMs: 300000 });
  }, [fetchdocs]);

  const estaAbierta = (nombre) => (nombre === seccionActual ? !actualCerrada : nombre === seccionAbierta);

  const toggleMenu = (nombre) => {
    if (nombre === seccionActual) setActualCerrada((cerrada) => !cerrada);
    else setSeccionAbierta((abierta) => (abierta === nombre ? null : nombre));
  };

  const handleMenuClick = (item, hasSubs) => {
    if (hasSubs) {
      if (!isVisuallyExpanded) setIsHovered(true);
      toggleMenu(item.name);
      return;
    }
    if (item.route) navigate(item.route);
  };

  const flotante = !isPinnedExpanded && isHovered;

  return (
    <div className={cn('relative h-screen shrink-0 transition-[width]', RITMO)} style={{ width: railWidth }}>
      <aside
        onPointerDown={pintarOnda}
        onMouseEnter={() => !isPinnedExpanded && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          'absolute inset-y-0 left-0 flex flex-col overflow-hidden border-r border-sidebar-line bg-sidebar text-sidebar-fg transition-[width,box-shadow,z-index]',
          RITMO,
          flotante ? 'z-[1200] shadow-3' : 'z-20'
        )}
        style={{ width: isVisuallyExpanded ? SIDEBAR_WIDTH_EXPANDED : SIDEBAR_WIDTH_COLLAPSED }}
      >
        <div className={cn('flex h-[72px] shrink-0 items-center transition-[padding]', RITMO, isVisuallyExpanded ? 'pl-5' : 'pl-3')}>
          <img src={logo} alt="IMA Express" className={cn('h-auto max-w-none shrink-0 transition-[width]', RITMO, isVisuallyExpanded ? 'w-[73px]' : 'w-10')} />
        </div>

        <nav
          ref={lista}
          aria-label="Menú principal"
          className="flex-1 scroll-py-8 overflow-x-hidden overflow-y-auto px-2.5 pt-1 data-hay-mas:[mask-image:linear-gradient(to_bottom,#000_calc(100%-14px),transparent)] [scrollbar-width:none]"
        >
          <ul className="flex list-none flex-col gap-0.5 pb-6">
            {menuFiltrado.map((item) => {
              const hasSubs = !!(item.subItems && item.subItems.length > 0);
              const isOpen = estaAbierta(item.name);
              const Icono = iconMap[item.name] || ListIcon;
              const contieneActual = hasSubs && item.name === seccionActual;
              const isActive = rutaActual === item.route;
              const resaltado = isActive || (contieneActual && !(isOpen && isVisuallyExpanded));

              const boton = (
                <button
                  type="button"
                  data-slot="menu-lateral"
                  onClick={() => handleMenuClick(item, hasSubs)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-expanded={hasSubs ? isOpen && isVisuallyExpanded : undefined}
                  aria-label={isVisuallyExpanded ? undefined : item.name}
                  className={cn(
                    FILA, 'h-9 gap-3 px-3',
                    resaltado
                      ? 'bg-sidebar-3 text-sidebar-fg-fuerte'
                      : 'hover:bg-sidebar-2 hover:text-sidebar-fg-fuerte',
                    contieneActual && !resaltado && 'text-sidebar-fg-fuerte'
                  )}
                >
                  <Icono
                    weight={isActive || contieneActual ? 'fill' : 'regular'}
                    className={cn('size-[19px] shrink-0', (isActive || contieneActual) && 'text-sidebar-marca')}
                  />
                  <Etiqueta visible={isVisuallyExpanded}>
                    <span className="truncate">{item.name}</span>
                    {!(hasSubs && isOpen) && <InsigniaResumida counts={notificaciones[item.name]} />}
                    {hasSubs && (
                      <CaretDownIcon
                        className={cn(
                          'size-3 shrink-0 text-sidebar-fg-tenue transition-transform duration-200 ease-salida',
                          (isOpen || insigniasVisibles(notificaciones[item.name]).length === 0) && 'ml-auto',
                          isOpen && 'rotate-180'
                        )}
                      />
                    )}
                  </Etiqueta>
                  <PuntoAviso counts={notificaciones[item.name]} visible={!isVisuallyExpanded} />
                </button>
              );

              return (
                <li key={item.name}>
                  <Tooltip texto={item.name} lado="right" apagado={isVisuallyExpanded}>{boton}</Tooltip>

                  {hasSubs && (
                    <Collapse
                      in={isOpen && isVisuallyExpanded}
                      onTransitionEnd={(e) => { if (isOpen && isVisuallyExpanded && contieneActual && e.target === e.currentTarget) mostrarActual(); }}
                      className="duration-[240ms]! ease-[cubic-bezier(0.4,0,0.2,1)]! [&>*]:overflow-clip!"
                    >
                      <ul className="mt-0.5 mb-1.5 ml-[21px] flex w-[206px] list-none flex-col gap-px border-l border-sidebar-line pl-3">
                        {item.subItems.map((subItem) => {
                          const isSubActive = rutaActual === subItem.route;
                          return (
                            <li key={subItem.name}>
                              <button
                                type="button"
                                data-slot="menu-lateral"
                                onClick={() => subItem.route && navigate(subItem.route)}
                                aria-current={isSubActive ? 'page' : undefined}
                                className={cn(
                                  FILA, 'h-8 gap-2 px-2.5 text-left',
                                  isSubActive
                                    ? 'bg-sidebar-3 text-sidebar-fg-fuerte'
                                    : 'hover:bg-sidebar-2 hover:text-sidebar-fg-fuerte'
                                )}
                              >
                                <span className="truncate">{subItem.name}</span>
                                <Insignias counts={subnotificaciones[subItem.name]} />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </Collapse>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 flex-col gap-0.5 border-t border-sidebar-line p-2.5">
          {hayActualizacion(actualizacion) && (
            <Tooltip texto={textoActualizar} lado="right" apagado={isVisuallyExpanded}>
              <button
                type="button"
                data-slot="menu-lateral"
                onClick={() => ejecutarActualizacion(botonActualizar.accion)}
                disabled={descargando}
                aria-label={textoActualizar}
                className={cn(
                  FILA, 'mb-1 h-9 gap-3 px-3 bg-[#16803c] font-semibold text-white hover:bg-[#12692f] disabled:cursor-progress disabled:bg-sidebar-3 disabled:text-sidebar-fg'
                )}
              >
                <DownloadSimpleIcon className="size-[19px] shrink-0" />
                <Etiqueta visible={isVisuallyExpanded}>{textoActualizar}</Etiqueta>
              </button>
            </Tooltip>
          )}
          {descargando && (
            <div className="mb-1 h-1 overflow-hidden rounded-full bg-sidebar-3">
              <div className="h-full rounded-full bg-[#22c55e] transition-[width]" style={{ width: `${actualizacion.porcentaje}%` }} />
            </div>
          )}

          <Tooltip texto="Dejar el menú abierto" lado="right" apagado={isVisuallyExpanded}>
            <button
              type="button"
              data-slot="menu-lateral"
              onClick={() => { setMode(isPinnedExpanded ? 'collapsed' : 'expanded'); setIsHovered(false); }}
              aria-label={isPinnedExpanded ? 'Mostrar solo íconos' : 'Dejar el menú abierto'}
              className={cn(FILA, 'h-9 gap-3 px-3 hover:bg-sidebar-2 hover:text-sidebar-fg-fuerte')}
            >
              {isPinnedExpanded ? <ArrowLineLeftIcon className="size-[19px] shrink-0" /> : <ArrowLineRightIcon className="size-[19px] shrink-0" />}
              <Etiqueta visible={isVisuallyExpanded}>{isPinnedExpanded ? 'Solo íconos' : 'Dejar abierto'}</Etiqueta>
            </button>
          </Tooltip>

          <Tooltip texto="Cerrar sesión" lado="right" apagado={isVisuallyExpanded}>
            <button
              type="button"
              data-slot="menu-lateral"
              onClick={logout}
              aria-label="Cerrar sesión"
              className={cn(FILA, 'h-9 gap-3 px-3 hover:bg-[#3a1a22] hover:text-[#ffb3ae]')}
            >
              <SignOutIcon className="size-[19px] shrink-0" />
              <Etiqueta visible={isVisuallyExpanded}>Cerrar sesión</Etiqueta>
            </button>
          </Tooltip>
        </div>
      </aside>
    </div>
  );
};

export default Sidebar;
