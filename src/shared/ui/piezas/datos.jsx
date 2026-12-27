import { Children, cloneElement, isValidElement, useContext, useRef } from 'react';
import { ArrowDownIcon } from '@phosphor-icons/react/dist/csr/ArrowDown';
import { ArrowUpIcon } from '@phosphor-icons/react/dist/csr/ArrowUp';
import { CaretLeftIcon } from '@phosphor-icons/react/dist/csr/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { cn } from '../clases';
import { useIndicador } from '../animar';
import { IconButton } from './acciones';
import { useDesborde } from '../useDesborde';
import { Pieza } from './base';
import { SeccionTabla, TablaContexto } from './contextos';

/**
 * El marco que desplaza una tabla ancha.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {boolean} [props.fijarUltima] Si la última columna, la de acciones, se queda a la vista al desplazar.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const TableContainer = ({ component = 'div', fijarUltima = false, className, ...props }) => {
  const caja = useDesborde();
  return <Pieza como={component} ref={caja} base={cn('ImaTableContainer-root', fijarUltima && 'ultima-fija')} className={className} {...props} />;
};

/**
 * Una tabla.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {boolean} [props.stickyHeader] Si el encabezado se queda fijo.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const Table = ({ size = 'medium', stickyHeader = false, className, ...props }) => (
  <TablaContexto.Provider value={{ size, stickyHeader }}>
    <Pieza como="table" base={cn('ImaTable-root', stickyHeader && 'encabezado-fijo')} className={className} {...props} />
  </TablaContexto.Provider>
);

/**
 * El encabezado de una tabla.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const TableHead = (props) => <SeccionTabla.Provider value="encabezado"><Pieza como="thead" base="ImaTableHead-root" {...props} /></SeccionTabla.Provider>;
/**
 * El cuerpo de una tabla.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const TableBody = (props) => <SeccionTabla.Provider value="cuerpo"><Pieza como="tbody" base="ImaTableBody-root" {...props} /></SeccionTabla.Provider>;
/**
 * El pie de una tabla.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const TableFooter = (props) => <SeccionTabla.Provider value="pie"><Pieza como="tfoot" base="ImaTableFooter-root" {...props} /></SeccionTabla.Provider>;

/**
 * Una fila.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.hover] Si se resalta al pasar el ratón.
 * @param {boolean} [props.selected] Si está elegido.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const TableRow = ({ hover = false, selected = false, className, ...props }) => (
  <Pieza como="tr" base={cn('ImaTableRow-root', hover && 'ImaTableRow-hover', selected && 'Ima-selected', props.onClick && 'pulsable')} className={className} {...props} />
);

/**
 * Una celda; sabe si está en el encabezado.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {string} [props.align] Alineación.
 * @param {string} [props.padding] Relleno: normal, checkbox o none.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {(string|boolean)} [props.sortDirection] Orden aplicado a la columna.
 * @param {string} [props.variant] Variante visual.
 * @param {string} [props.scope] A qué nombra el encabezado.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const TableCell = ({ component, align, padding, size, sortDirection, variant, scope, className, ...props }) => {
  const tabla = useContext(TablaContexto);
  const enEncabezado = useContext(SeccionTabla) === 'encabezado' || variant === 'head';
  return (
    <Pieza
      como={component || (enEncabezado ? 'th' : 'td')}
      scope={scope ?? (enEncabezado && !component ? 'col' : undefined)}
      aria-sort={sortDirection ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
      base={cn('ImaTableCell-root', enEncabezado && 'ImaTableCell-head', (size ?? tabla.size) === 'small' && 'compacta', padding === 'checkbox' && 'de-casilla', padding === 'none' && 'sin-relleno', align && align !== 'inherit' && `alinea-${align}`)}
      className={className}
      {...props}
    />
  );
};

/**
 * El título de una columna que se puede ordenar.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.active] Si es la columna ordenada.
 * @param {(string|object)} [props.direction] Dirección del acomodo o del orden.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const TableSortLabel = ({ active = false, direction = 'asc', children, ...props }) => {
  const Flecha = direction === 'desc' ? ArrowDownIcon : ArrowUpIcon;
  return (
    <Pieza como="button" type="button" data-slot="button" base={cn('ImaTableSortLabel-root', active && 'Ima-active')} {...props}>
      {children}
      <Flecha className="ImaTableSortLabel-icon" weight="bold" />
    </Pieza>
  );
};

const rangoPorDefecto = ({ from, to, count }) => `${from}–${to} de ${count}`;

/**
 * El pie para cambiar de página.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {number} [props.count] Total de filas.
 * @param {number} [props.page] Página actual, desde cero.
 * @param {number} [props.rowsPerPage] Filas por página.
 * @param {Function} [props.onPageChange] Recibe el evento y la página nueva.
 * @param {Function} [props.onRowsPerPageChange] Recibe el evento del tamaño.
 * @param {Array} [props.rowsPerPageOptions] Tamaños que se ofrecen.
 * @param {string} [props.labelRowsPerPage] Texto junto al tamaño.
 * @param {Function} [props.labelDisplayedRows] Texto del rango visible.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const TablePagination = ({
  component = 'div', count, page, rowsPerPage, onPageChange, onRowsPerPageChange, rowsPerPageOptions = [10, 25, 50], labelRowsPerPage = 'Filas por página:', labelDisplayedRows = rangoPorDefecto, className, ...props
}) => {
  const desde = count === 0 ? 0 : page * rowsPerPage + 1;
  const hasta = rowsPerPage === -1 ? count : Math.min(count, (page + 1) * rowsPerPage);
  const ultima = rowsPerPage === -1 || hasta >= count;
  const opciones = rowsPerPageOptions.map((o) => (typeof o === 'object' ? o : { label: String(o), value: o }));
  return (
    <Pieza como={component} base="ImaTablePagination-root" className={className} {...props}>
      {opciones.length > 1 && (
        <label className="ImaTablePagination-selectLabel">
          {labelRowsPerPage}
          <select data-slot="select" value={rowsPerPage} onChange={onRowsPerPageChange}>
            {opciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      )}
      <span className="ImaTablePagination-displayedRows">{labelDisplayedRows({ from: desde, to: hasta, count, page })}</span>
      <span className="ImaTablePagination-actions">
        <IconButton size="small" aria-label="Página anterior" disabled={page === 0} onClick={(e) => onPageChange(e, page - 1)}><CaretLeftIcon /></IconButton>
        <IconButton size="small" aria-label="Página siguiente" disabled={ultima} onClick={(e) => onPageChange(e, page + 1)}><CaretRightIcon /></IconButton>
      </span>
    </Pieza>
  );
};

/**
 * Una barra de pestañas con manejo de teclado.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {*} [props.value] Valor actual.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @param {string} [props.variant] Variante visual.
 * @param {object} [props.TabIndicatorProps] Propiedades de la línea activa.
 * @param {object} [props.slotProps] Propiedades por parte de la pieza.
 * @param {boolean} [props.centered] Si van centradas.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} props.children Contenido.
 * @param {string} props."aria-label" Nombre para lectores de pantalla.
 * @returns {object} La pieza.
 */
export const Tabs = ({ value, onChange, variant, TabIndicatorProps, slotProps, centered, className, children, 'aria-label': nombre, ...props }) => {
  const lista = useRef(null);
  const sinLinea = (TabIndicatorProps ?? slotProps?.indicator)?.style?.display === 'none' || (TabIndicatorProps ?? slotProps?.indicator)?.sx?.display === 'none';
  useIndicador(lista, value, sinLinea ? { capa: '::before' } : { margen: 12 });
  const pestanas = Children.toArray(children).filter(isValidElement);
  const mover = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const nodos = [...lista.current.querySelectorAll('[role="tab"]:not([disabled])')];
    const i = nodos.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const destino = { ArrowRight: (i + 1) % nodos.length, ArrowLeft: (i - 1 + nodos.length) % nodos.length, Home: 0, End: nodos.length - 1 }[e.key];
    nodos[destino].focus();
    nodos[destino].click();
  };
  return (
    <Pieza base={cn('ImaTabs-root', sinLinea && 'sin-linea', variant === 'fullWidth' && 'repartidas', centered && 'centradas')} className={className} {...props}>
      <div ref={lista} role="tablist" aria-label={nombre} className="ImaTabs-flexContainer" onKeyDown={mover}>
        {pestanas.map((p, i) => {
          const suyo = p.props.value ?? i;
          return cloneElement(p, { value: suyo, activa: suyo === value, elegir: onChange });
        })}
      </div>
    </Pieza>
  );
};

/**
 * Una pestaña de Tabs.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.label] Texto visible.
 * @param {object} [props.icon] Icono.
 * @param {string} [props.iconPosition] Dónde va el icono.
 * @param {*} [props.value] Valor actual.
 * @param {boolean} [props.activa] Si es la abierta; la pone Tabs.
 * @param {Function} [props.elegir] Avisa a Tabs; la pone Tabs.
 * @param {Function} [props.onClick] Qué hacer al pulsar.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const Tab = ({ label, icon, iconPosition = 'top', value, activa = false, elegir, onClick, disabled, className, ...props }) => (
  <Pieza
    como="button"
    type="button"
    role="tab"
    data-slot="tabs-trigger"
    aria-selected={activa}
    tabIndex={activa ? 0 : -1}
    disabled={disabled}
    onClick={(e) => { onClick?.(e); if (!activa) elegir?.(e, value); }}
    base={cn('ImaTab-root', activa && 'Ima-selected', disabled && 'Ima-disabled', icon && `icono-${iconPosition}`)}
    className={className}
    {...props}
  >
    {icon}
    {label}
  </Pieza>
);

/**
 * Una lista.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {boolean} [props.dense] Si va más apretada.
 * @param {boolean} [props.disablePadding] Si no lleva relleno.
 * @param {object} [props.subheader] Título de la lista.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const List = ({ component = 'ul', dense, disablePadding = false, subheader, children, ...props }) => (
  <Pieza como={component} base={cn('ImaList-root', disablePadding && 'sin-relleno', dense && 'densa')} {...props}>{subheader}{children}</Pieza>
);

/**
 * Un renglón de una lista.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {(object|boolean)} [props.divider] Línea entre elementos.
 * @param {boolean} [props.disablePadding] Si no lleva relleno.
 * @param {boolean} [props.selected] Si está elegido.
 * @param {boolean} [props.button] Si responde como botón.
 * @param {object} [props.secondaryAction] Control del extremo derecho.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const ListItem = ({ component = 'li', divider = false, disablePadding = false, selected = false, button, secondaryAction, className, children, ...props }) => (
  <Pieza
    como={component}
    base={cn('ImaListItem-root', divider && 'con-linea', disablePadding && 'sin-relleno', secondaryAction && 'con-accion', selected && 'Ima-selected', (button || props.onClick) && 'pulsable')}
    className={className}
    {...props}
  >
    {children}
    {secondaryAction && <div className="ImaListItem-accion">{secondaryAction}</div>}
  </Pieza>
);

/**
 * Un renglón que se puede pulsar.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {boolean} [props.selected] Si está elegido.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {(object|boolean)} [props.divider] Línea entre elementos.
 * @param {Function} [props.onClick] Qué hacer al pulsar.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const ListItemButton = ({ component = 'div', selected = false, disabled = false, divider = false, onClick, className, ...props }) => (
  <Pieza
    como={component}
    role="button"
    tabIndex={disabled ? -1 : 0}
    aria-disabled={disabled || undefined}
    onClick={disabled ? undefined : onClick}
    onKeyDown={(e) => { if (!disabled && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick?.(e); } }}
    base={cn('ImaListItem-root pulsable', divider && 'con-linea', selected && 'Ima-selected', disabled && 'Ima-disabled')}
    className={className}
    {...props}
  />
);

/**
 * El icono de un renglón.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const ListItemIcon = (props) => <Pieza base="ImaListItemIcon-root" {...props} />;

/**
 * El texto de un renglón.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.primary] Texto principal.
 * @param {object} [props.secondary] Texto de apoyo.
 * @param {object} [props.primaryTypographyProps] Propiedades del texto principal.
 * @param {object} [props.secondaryTypographyProps] Propiedades del texto de apoyo.
 * @param {object} [props.slotProps] Propiedades por parte de la pieza.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const ListItemText = ({ primary, secondary, primaryTypographyProps, secondaryTypographyProps, slotProps, children, ...props }) => {
  const { variant: _v, component: _c, fontWeight, color, fontSize, noWrap, sx: sxPrimero, ...uno } = { ...primaryTypographyProps, ...slotProps?.primary };
  const { variant: _w, component: _d, fontWeight: peso2, color: color2, fontSize: medida2, noWrap: linea2, sx: sxSegundo, ...dos } = { ...secondaryTypographyProps, ...slotProps?.secondary };
  return (
    <Pieza base="ImaListItemText-root" {...props}>
      {(primary ?? children) !== undefined && <Pieza como="span" base={cn('ImaListItemText-primary', noWrap && 'en-una-linea')} sistema={{ fontWeight, color, fontSize }} sx={sxPrimero} {...uno}>{primary ?? children}</Pieza>}
      {secondary && <Pieza base={cn('ImaListItemText-secondary', linea2 && 'en-una-linea')} sistema={{ fontWeight: peso2, color: color2, fontSize: medida2 }} sx={sxSegundo} {...dos}>{secondary}</Pieza>}
    </Pieza>
  );
};
