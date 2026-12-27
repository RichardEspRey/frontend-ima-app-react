import { cloneElement, isValidElement } from 'react';
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { InfoIcon } from '@phosphor-icons/react/dist/csr/Info';
import { WarningIcon } from '@phosphor-icons/react/dist/csr/Warning';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { cn } from '@/lib/utils';
import { Tooltip as TooltipBase } from '../tooltip';
import { ContenidoBoton } from '../palomita';
import { Pieza } from './base';
import { GrupoBotones } from './contextos';
import { useContext } from 'react';

const etiquetaBoton = (component, href) => component || (href ? 'a' : 'button');

export const ButtonBase = ({ component, href, disabled, className, ...props }) => {
  const como = etiquetaBoton(component, href);
  return <Pieza como={como} href={href} data-slot="button" type={como === 'button' ? 'button' : undefined} disabled={como === 'button' ? disabled : undefined} base="ImaButtonBase-root" className={className} {...props} />;
};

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

export const Tooltip = ({ title, placement = 'top', children }) => {
  if (!title || !isValidElement(children)) return children;
  const nombre = typeof title === 'string' && !children.props['aria-label'] ? { 'aria-label': title } : null;
  const soloIcono = children.type === IconButton;
  return <TooltipBase texto={title} lado={placement.split('-')[0]}>{nombre && soloIcono ? cloneElement(children, nombre) : children}</TooltipBase>;
};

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
