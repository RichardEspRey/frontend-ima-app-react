import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Popover } from 'radix-ui';
import { conservarFoco } from '../../lib/foco';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { cn } from '../clases';
import { useDespedida } from '../animar';
import { Pieza } from './base';
import { ListaOpciones, PanelPlegable } from './contextos';

const ENFOCABLES = 'a[href],button:not([disabled]),input:not([disabled]):not([tabindex="-1"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const Capa = ({ onClose, disableEscapeKeyDown = false, className, children, ...props }) => {
  const raiz = useRef(null);
  const abajo = useRef(false);
  const [previo] = useState(() => document.activeElement);
  useDespedida(raiz);

  useEffect(() => {
    const nodo = raiz.current;
    if (nodo && !nodo.contains(document.activeElement)) nodo.focus({ preventScroll: true });
    return () => { if (previo?.isConnected) previo.focus?.({ preventScroll: true }); };
  }, [previo]);

  const alTeclear = (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) {
      e.stopPropagation();
      if (!disableEscapeKeyDown) onClose?.(e, 'escapeKeyDown');
      return;
    }
    if (e.key !== 'Tab' || !raiz.current?.contains(e.target)) return;
    const lista = [...raiz.current.querySelectorAll(ENFOCABLES)].filter((n) => n.offsetParent !== null);
    if (lista.length === 0) return;
    const primero = lista[0];
    const ultimo = lista[lista.length - 1];
    if (e.shiftKey && (document.activeElement === primero || document.activeElement === raiz.current)) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  };

  return createPortal(
    <div
      ref={raiz}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      className={cn('ImaCapa', className)}
      onKeyDown={alTeclear}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => { abajo.current = Boolean(e.target.dataset?.fondo); }}
      onMouseUp={(e) => { if (abajo.current && e.target.dataset?.fondo) onClose?.(e, 'backdropClick'); abajo.current = false; }}
      {...props}
    >
      {children}
    </div>,
    document.body
  );
};

const TOPES = { xs: 444, sm: 600, md: 900, lg: 1200, xl: 1536 };

/**
 * Una ventana sobre la pantalla.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.open] Si está abierto.
 * @param {Function} [props.onClose] Qué hacer al cerrar.
 * @param {(string|boolean)} [props.maxWidth] Ancho máximo.
 * @param {boolean} [props.fullWidth] Si ocupa todo el ancho.
 * @param {boolean} [props.fullScreen] Si ocupa toda la pantalla.
 * @param {string} [props.scroll] Qué se desplaza: paper o body.
 * @param {object} [props.PaperProps] Propiedades de la hoja.
 * @param {object} [props.slotProps] Propiedades por parte de la pieza.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @param {boolean} [props.disableEscapeKeyDown] Si Escape no la cierra.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Dialog = ({ open, onClose, maxWidth = 'sm', fullWidth = false, fullScreen = false, scroll = 'paper', PaperProps, slotProps, sx, className, disableEscapeKeyDown, children, ...props }) => {
  if (!open) return null;
  const { sx: sxHoja, className: claseHoja, component = 'div', ...hoja } = { ...PaperProps, ...slotProps?.paper };
  return (
    <Capa onClose={onClose} disableEscapeKeyDown={disableEscapeKeyDown} className={cn('ImaDialog-root', scroll === 'body' && 'corre-entero')} {...props}>
      <Pieza data-fondo="1" base="ImaDialog-container" className={className} sx={sx}>
        <Pieza
          como={component}
          base={cn('ImaDialog-paper', fullWidth && 'completa', fullScreen && 'pantalla-completa')}
          className={claseHoja}
          sx={sxHoja}
          sistema={maxWidth && !fullScreen ? { maxWidth: TOPES[maxWidth] ?? maxWidth } : {}}
          {...hoja}
        >
          {children}
        </Pieza>
      </Pieza>
    </Capa>
  );
};

/**
 * El título de una ventana.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @returns {object} La pieza.
 */
export const DialogTitle = ({ component = 'h2', ...props }) => <Pieza como={component} base="ImaDialogTitle-root" {...props} />;
/**
 * El cuerpo de una ventana.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.dividers] Si lleva líneas arriba y abajo.
 * @returns {object} La pieza.
 */
export const DialogContent = ({ dividers = false, ...props }) => <Pieza base={cn('ImaDialogContent-root', dividers && 'con-lineas')} {...props} />;
/**
 * Los botones del pie de una ventana.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const DialogActions = ({ ...props }) => <Pieza base="ImaDialogActions-root" {...props} />;

/**
 * Un panel que sale de un lado.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.open] Si está abierto.
 * @param {Function} [props.onClose] Qué hacer al cerrar.
 * @param {string} [props.anchor] Lado del que sale.
 * @param {object} [props.PaperProps] Propiedades de la hoja.
 * @param {object} [props.slotProps] Propiedades por parte de la pieza.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Drawer = ({ open, onClose, anchor = 'left', PaperProps, slotProps, sx, children, ...props }) => {
  if (!open) return null;
  return (
    <Capa onClose={onClose} className="ImaDrawer-root" {...props}>
      <Pieza data-fondo="1" base="ImaDrawer-fondo" sx={sx} />
      <Pieza base={cn('ImaDrawer-paper', `lado-${anchor}`)} {...PaperProps} {...slotProps?.paper}>{children}</Pieza>
    </Capa>
  );
};

/**
 * Una capa libre sobre la pantalla.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.open] Si está abierto.
 * @param {Function} [props.onClose] Qué hacer al cerrar.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Modal = ({ open, onClose, children, ...props }) => {
  if (!open) return null;
  return (
    <Capa onClose={onClose} className="ImaModal-root" {...props}>
      <div data-fondo="1" className="ImaDrawer-fondo" />
      {children}
    </Capa>
  );
};

const AvisoAbajo = ({ children }) => {
  const raiz = useRef(null);
  useDespedida(raiz);
  return <div ref={raiz} className="ImaSnackbar-root" role="status">{children}</div>;
};

/**
 * Un aviso flotante.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.open] Si está abierto.
 * @param {number} [props.autoHideDuration] Milisegundos antes de cerrarse sola.
 * @param {Function} [props.onClose] Qué hacer al cerrar.
 * @param {object} [props.message] Texto del aviso.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Snackbar = ({ open, autoHideDuration, onClose, message, children }) => {
  const cerrar = useRef(onClose);
  useEffect(() => { cerrar.current = onClose; });
  useEffect(() => {
    if (!open || !autoHideDuration) return undefined;
    const id = setTimeout(() => cerrar.current?.(null, 'timeout'), autoHideDuration);
    return () => clearTimeout(id);
  }, [open, autoHideDuration]);
  return open ? createPortal(<AvisoAbajo>{children || message}</AvisoAbajo>, document.body) : null;
};

const DURACION = 200;

/**
 * Abre y cierra su contenido con una transición corta.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.in] Si se muestra.
 * @param {boolean} [props.unmountOnExit] Si se quita del árbol al cerrarse.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Collapse = ({ in: abierto = false, unmountOnExit = false, className, children, ...props }) => {
  const [montado, setMontado] = useState(abierto);
  const [extendido, setExtendido] = useState(abierto);
  if (abierto && !montado) setMontado(true);

  useEffect(() => {
    if (abierto) {
      const id = requestAnimationFrame(() => setExtendido(true));
      return () => cancelAnimationFrame(id);
    }
    setExtendido(false);
    const id = setTimeout(() => setMontado(false), DURACION);
    return () => clearTimeout(id);
  }, [abierto]);

  if (unmountOnExit && !montado) return null;
  return (
    <Pieza base={cn('ImaCollapse-root', extendido && 'extendido')} className={className} inert={!abierto} {...props}>
      <div className="ImaCollapse-dentro">{children}</div>
    </Pieza>
  );
};

/**
 * Muestra u oculta su contenido.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.in] Si se muestra.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Zoom = ({ in: visible = true, children }) => (visible ? children : null);

/**
 * Un bloque que se abre y se cierra.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.defaultExpanded] Si empieza abierto.
 * @param {boolean} [props.expanded] Si está abierto, cuando se controla.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Accordion = ({ defaultExpanded = false, expanded, onChange, children, ...props }) => {
  const [propio, setPropio] = useState(defaultExpanded);
  const abierto = expanded ?? propio;
  const alternar = (e) => { setPropio(!abierto); onChange?.(e, !abierto); };
  return (
    <PanelPlegable.Provider value={{ abierto, alternar }}>
      <Pieza base="ImaAccordion-root" {...props}>{children}</Pieza>
    </PanelPlegable.Provider>
  );
};

/**
 * El encabezado que abre un Accordion.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.expandIcon] Icono del extremo.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const AccordionSummary = ({ expandIcon, children, ...props }) => {
  const { abierto, alternar } = useContext(PanelPlegable);
  return (
    <Pieza como="button" type="button" data-slot="button" aria-expanded={abierto} onClick={alternar} base="ImaAccordionSummary-root" {...props}>
      <span className="ImaAccordionSummary-content">{children}</span>
      <span className="ImaAccordionSummary-expandIconWrapper">{expandIcon || <CaretDownIcon />}</span>
    </Pieza>
  );
};

/**
 * El contenido de un Accordion.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const AccordionDetails = (props) => {
  const { abierto } = useContext(PanelPlegable);
  return abierto ? <Pieza base="ImaAccordionDetails-root" {...props} /> : null;
};

const moverFoco = (e) => {
  const opciones = [...e.currentTarget.querySelectorAll('[data-opcion]:not([aria-disabled="true"])')];
  if (opciones.length === 0) return;
  const actual = opciones.indexOf(document.activeElement);
  const destinos = { ArrowDown: (actual + 1) % opciones.length, ArrowUp: (actual - 1 + opciones.length) % opciones.length, Home: 0, End: opciones.length - 1 };
  if (e.key in destinos) {
    e.preventDefault();
    opciones[destinos[e.key]].focus();
  } else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) {
    const letra = e.key.toLowerCase();
    const orden = [...opciones.slice(actual + 1), ...opciones.slice(0, actual + 1)];
    orden.find((o) => o.textContent.trim().toLowerCase().startsWith(letra))?.focus();
  }
};

/**
 * El panel flotante de los menús y las listas, con manejo de teclado.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.rol] Papel para lectores de pantalla.
 * @param {string} [props.className] Clases adicionales.
 * @param {Function} [props.onKeyDown] Se llama al bajar una tecla.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const PanelOpciones = ({ rol = 'listbox', className, onKeyDown, children, ...props }) => (
  <Popover.Portal>
    <Popover.Content
      role={rol}
      sideOffset={4}
      collisionPadding={8}
      align="start"
      className={cn('ImaMenu-paper panel-suave', className)}
      onCloseAutoFocus={conservarFoco}
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        const nodo = e.currentTarget;
        const destino = nodo.querySelector('[data-opcion][aria-selected="true"]') || nodo.querySelector('[data-opcion]:not([aria-disabled="true"])');
        destino?.focus({ preventScroll: true });
        destino?.scrollIntoView({ block: 'nearest' });
      }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { moverFoco(e); if (e.key !== 'Escape') e.stopPropagation(); onKeyDown?.(e); }}
      {...props}
    >
      {children}
    </Popover.Content>
  </Popover.Portal>
);

/**
 * Una opción de Menu o de Select.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {*} [props.value] Valor actual.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {boolean} [props.selected] Si está elegido.
 * @param {Function} [props.onClick] Qué hacer al pulsar.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const MenuItem = ({ value, disabled = false, selected, onClick, className, children, ...props }) => {
  const lista = useContext(ListaOpciones);
  const marcado = selected ?? lista?.activo?.(value) ?? false;
  const pulsar = (e) => {
    if (disabled) return;
    onClick?.(e);
    lista?.elegir?.(value, e);
  };
  return (
    <Pieza
      role={lista?.elegir ? 'option' : 'menuitem'}
      tabIndex={-1}
      data-opcion=""
      aria-selected={lista?.elegir ? marcado : undefined}
      aria-disabled={disabled || undefined}
      onClick={pulsar}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pulsar(e); } }}
      onMouseMove={(e) => { if (!disabled) e.currentTarget.focus({ preventScroll: true }); }}
      base={cn('ImaMenuItem-root', marcado && 'Ima-selected', disabled && 'Ima-disabled')}
      className={className}
      {...props}
    >
      {children}
    </Pieza>
  );
};

/**
 * Un menú que aparece junto a otro elemento.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.anchorEl] Elemento junto al que aparece.
 * @param {boolean} [props.open] Si está abierto.
 * @param {Function} [props.onClose] Qué hacer al cerrar.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Menu = ({ anchorEl, open, onClose, children }) => {
  const ancla = useRef(null);
  const contenido = useRef(children);
  const abierto = Boolean(open && anchorEl);
  if (anchorEl) ancla.current = anchorEl;
  if (abierto) contenido.current = children;
  return (
    <Popover.Root open={abierto} onOpenChange={(v) => { if (!v) onClose?.({}, 'backdropClick'); }}>
      <Popover.Anchor virtualRef={ancla} />
      <PanelOpciones rol="menu">
        <ListaOpciones.Provider value={null}>{contenido.current}</ListaOpciones.Provider>
      </PanelOpciones>
    </Popover.Root>
  );
};

