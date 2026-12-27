import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Popover } from 'radix-ui';
import { conservarFoco } from '@/utils/foco';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { cn } from '@/lib/utils';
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

export const DialogTitle = ({ component = 'h2', ...props }) => <Pieza como={component} base="ImaDialogTitle-root" {...props} />;
export const DialogContent = ({ dividers = false, ...props }) => <Pieza base={cn('ImaDialogContent-root', dividers && 'con-lineas')} {...props} />;
export const DialogActions = ({ ...props }) => <Pieza base="ImaDialogActions-root" {...props} />;

export const Drawer = ({ open, onClose, anchor = 'left', PaperProps, slotProps, sx, children, ...props }) => {
  if (!open) return null;
  return (
    <Capa onClose={onClose} className="ImaDrawer-root" {...props}>
      <Pieza data-fondo="1" base="ImaDrawer-fondo" sx={sx} />
      <Pieza base={cn('ImaDrawer-paper', `lado-${anchor}`)} {...PaperProps} {...slotProps?.paper}>{children}</Pieza>
    </Capa>
  );
};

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

export const Zoom = ({ in: visible = true, children }) => (visible ? children : null);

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

export const AccordionSummary = ({ expandIcon, children, ...props }) => {
  const { abierto, alternar } = useContext(PanelPlegable);
  return (
    <Pieza como="button" type="button" data-slot="button" aria-expanded={abierto} onClick={alternar} base="ImaAccordionSummary-root" {...props}>
      <span className="ImaAccordionSummary-content">{children}</span>
      <span className="ImaAccordionSummary-expandIconWrapper">{expandIcon || <CaretDownIcon />}</span>
    </Pieza>
  );
};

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

