import { cloneElement, isValidElement } from 'react';
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { InfoIcon } from '@phosphor-icons/react/dist/csr/Info';
import { WarningIcon } from '@phosphor-icons/react/dist/csr/Warning';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { cn } from '../clases';
import { ContenidoBoton } from '../palomita';
import { Tooltip as TooltipBase } from '../controles/tooltip';
import { Pieza } from './base';
import { GrupoBotones } from './contextos';
import { useContext } from 'react';

const etiquetaBoton = (component, href) => component || (href ? 'a' : 'button');

/**
 * Un botón sin aspecto propio, para zonas que se pulsan.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {string} [props.href] Dirección, si navega.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const ButtonBase = ({ component, href, disabled, className, ...props }) => {
  const como = etiquetaBoton(component, href);
  return <Pieza como={como} href={href} data-slot="button" type={como === 'button' ? 'button' : undefined} disabled={como === 'button' ? disabled : undefined} base="ImaButtonBase-root" className={className} {...props} />;
};

/**
 * El botón de los formularios y barras.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {string} [props.href] Dirección, si navega.
 * @param {string} [props.variant] Variante visual.
 * @param {string} [props.color] Tono, por su nombre en la paleta.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {object} [props.startIcon] Icono antes del texto.
 * @param {object} [props.endIcon] Icono después del texto.
 * @param {boolean} [props.fullWidth] Si ocupa todo el ancho.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {string} [props.textoCargando] Lo que oye un lector de pantalla mientras carga.
 * @param {boolean} [props.loading] Si está trabajando.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Button = ({
  component, href, variant = 'text', color = 'primary', size = 'medium', startIcon, endIcon, fullWidth = false, disabled = false,
  loading = false, textoCargando, className, children, ...props
}) => {
  const como = etiquetaBoton(component, href);
  const apagado = disabled || loading;
  return (
    <Pieza
      como={como}
      href={apagado ? undefined : href}
      data-slot="button"
      type={como === 'button' ? 'button' : undefined}
      disabled={como === 'button' ? apagado : undefined}
      aria-disabled={apagado || undefined}
      aria-busy={loading || undefined}
      base={cn('ImaButton-root', `ImaButton-${variant}`, `tono-${color}`, `medida-${size}`, fullWidth && 'completo', loading ? 'en-curso' : disabled && 'Ima-disabled')}
      className={className}
      {...props}
    >
      <ContenidoBoton cargando={loading} texto={textoCargando}>
        {startIcon && <span className="ImaButton-startIcon">{startIcon}</span>}
        {children}
        {endIcon && <span className="ImaButton-endIcon">{endIcon}</span>}
      </ContenidoBoton>
    </Pieza>
  );
};

/**
 * Un botón que solo lleva icono.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {string} [props.href] Dirección, si navega.
 * @param {string} [props.color] Tono, por su nombre en la paleta.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const IconButton = ({ component, href, color = 'default', size = 'medium', disabled = false, className, ...props }) => {
  const como = etiquetaBoton(component, href);
  return (
    <Pieza
      como={como}
      href={disabled ? undefined : href}
      data-slot="button"
      type={como === 'button' ? 'button' : undefined}
      disabled={como === 'button' ? disabled : undefined}
      aria-disabled={disabled || undefined}
      base={cn('ImaIconButton-root', `tono-${color}`, `medida-${size}`, disabled && 'Ima-disabled')}
      className={className}
      {...props}
    />
  );
};

/**
 * La ayuda que aparece al pasar el ratón o llegar con el teclado.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.title] Texto de la ayuda.
 * @param {string} [props.placement] Lado en el que aparece.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Tooltip = ({ title, placement = 'top', children }) => {
  if (!title || !isValidElement(children)) return children;
  const nombre = typeof title === 'string' && !children.props['aria-label'] ? { 'aria-label': title } : null;
  const soloIcono = children.type === IconButton;
  return <TooltipBase texto={title} lado={placement.split('-')[0]}>{nombre && soloIcono ? cloneElement(children, nombre) : children}</TooltipBase>;
};

/**
 * Una ficha pequeña: un estatus, un filtro o una etiqueta.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.label] Texto visible.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {string} [props.color] Tono, por su nombre en la paleta.
 * @param {string} [props.variant] Variante visual.
 * @param {object} [props.icon] Icono.
 * @param {object} [props.avatar] Avatar antes del texto.
 * @param {Function} [props.onDelete] Qué hacer al quitarla; sin esto no hay botón de quitar.
 * @param {object} [props.deleteIcon] Icono del botón de quitar.
 * @param {Function} [props.onClick] Qué hacer al pulsar.
 * @param {boolean} [props.clickable] Si responde al ratón.
 * @param {string} [props.component] Etiqueta HTML o componente que se pinta.
 * @param {string} [props.href] Dirección, si navega.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const Chip = ({ label, size = 'medium', color = 'default', variant = 'filled', icon, avatar, onDelete, deleteIcon, onClick, clickable, component, href, disabled = false, className, ...props }) => {
  const como = component || (href ? 'a' : onClick ? 'button' : 'span');
  const cierre = isValidElement(deleteIcon) ? deleteIcon : <XIcon weight="bold" />;
  return (
    <Pieza
      como={como}
      href={href}
      data-slot="ficha"
      type={como === 'button' ? 'button' : undefined}
      disabled={como === 'button' ? disabled : undefined}
      onClick={onClick}
      base={cn('ImaChip-root', `ImaChip-${variant}`, `tono-${color}`, `medida-${size}`, (onClick || clickable || href) && 'pulsable', disabled && 'Ima-disabled')}
      className={className}
      {...props}
    >
      {avatar}
      {isValidElement(icon) && cloneElement(icon, { className: cn('ImaChip-icon', icon.props.className) })}
      <span className="ImaChip-label">{label}</span>
      {onDelete && cloneElement(cierre, {
        className: cn('ImaChip-deleteIcon', cierre.props.className),
        role: 'button',
        'aria-label': 'Quitar',
        onClick: (e) => { e.stopPropagation(); onDelete(e); },
      })}
    </Pieza>
  );
};

const ICONO_AVISO = { error: WarningCircleIcon, warning: WarningIcon, success: CheckCircleIcon, info: InfoIcon };

/**
 * Un aviso dentro de la pantalla.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.severity] Gravedad: success, info, warning o error.
 * @param {object} [props.icon] Icono.
 * @param {object} [props.action] Control del extremo derecho.
 * @param {Function} [props.onClose] Qué hacer al cerrar.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Alert = ({ severity = 'success', icon, action, onClose, children, ...props }) => {
  const Icono = ICONO_AVISO[severity];
  return (
    <Pieza role="alert" base={cn('ImaAlert-root', `tono-${severity}`)} {...props}>
      {icon !== false && <span className="ImaAlert-icon">{icon || <Icono weight="fill" />}</span>}
      <div className="ImaAlert-message">{children}</div>
      {(action || onClose) && (
        <div className="ImaAlert-action">
          {action}
          {!action && onClose && <IconButton size="small" color="inherit" aria-label="Cerrar" onClick={onClose}><XIcon /></IconButton>}
        </div>
      )}
    </Pieza>
  );
};

/**
 * Un grupo de botones que se marcan.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {*} [props.value] Valor actual.
 * @param {boolean} [props.exclusive] Si solo admite una opción.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {boolean} [props.fullWidth] Si ocupa todo el ancho.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const ToggleButtonGroup = ({ value, exclusive = false, onChange, size = 'medium', disabled = false, fullWidth = false, children, ...props }) => {
  const elegir = (evento, elegido) => {
    if (exclusive) {
      onChange?.(evento, value === elegido ? null : elegido);
      return;
    }
    const lista = Array.isArray(value) ? value : [];
    onChange?.(evento, lista.includes(elegido) ? lista.filter((v) => v !== elegido) : [...lista, elegido]);
  };
  const activo = (v) => (exclusive ? value === v : Array.isArray(value) && value.includes(v));
  return (
    <GrupoBotones.Provider value={{ elegir, activo, size, disabled }}>
      <Pieza role="group" base={cn('ImaToggleButtonGroup-root', fullWidth && 'completo')} {...props}>{children}</Pieza>
    </GrupoBotones.Provider>
  );
};

/**
 * Un botón de ToggleButtonGroup.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {*} [props.value] Valor actual.
 * @param {boolean} [props.selected] Si está elegido.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {Function} [props.onClick] Qué hacer al pulsar.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @returns {object} La pieza.
 */
export const ToggleButton = ({ value, selected, disabled, size, onClick, onChange, ...props }) => {
  const grupo = useContext(GrupoBotones);
  const marcado = selected ?? grupo?.activo(value) ?? false;
  const apagado = disabled ?? grupo?.disabled ?? false;
  return (
    <Pieza
      como="button"
      type="button"
      data-slot="button"
      aria-pressed={marcado}
      disabled={apagado}
      onClick={(e) => { onClick?.(e, value); onChange?.(e, value); grupo?.elegir(e, value); }}
      base={cn('ImaToggleButton-root', grupo && 'ImaToggleButtonGroup-grouped', `medida-${size ?? grupo?.size ?? 'medium'}`, marcado && 'Ima-selected', apagado && 'Ima-disabled')}
      {...props}
    />
  );
};
