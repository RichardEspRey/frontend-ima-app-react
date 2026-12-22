import { useId } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { cn } from '../clases';

const CONTROL =
  'h-9 w-full min-w-0 rounded-md border border-line-strong bg-surface text-sm text-fg shadow-1 transition-[border-color,box-shadow] duration-150 placeholder:text-fg-subtle hover:border-fg-faint focus:border-marca-texto focus:ring-[3px] focus:ring-anillo disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-fg-faint';

const Marco = ({ id, etiqueta, icono: Icono, className, children }) => (
  <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
    <label htmlFor={id} className="text-xs font-semibold text-fg-muted">{etiqueta}</label>
    <div className="relative">
      {Icono && <Icono className="pointer-events-none absolute top-1/2 left-2.5 z-1 size-4 -translate-y-1/2 text-fg-subtle" />}
      {children}
    </div>
  </div>
);

/**
 * Un campo de texto para barras de filtros.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.etiqueta] Nombre visible o para lectores de pantalla.
 * @param {Function} [props.icono] Componente del icono.
 * @param {string} [props.className] Clases adicionales.
 * @param {string} [props.claseControl] Clases del control.
 * @returns {object} La pieza.
 */
export const CampoTexto = ({ etiqueta, icono, className, claseControl, ...props }) => {
  const id = useId();
  return (
    <Marco id={id} etiqueta={etiqueta} icono={icono} className={className}>
      <input id={id} data-slot="input" className={cn(CONTROL, icono ? 'pr-3 pl-8' : 'px-3', claseControl)} {...props} />
    </Marco>
  );
};

/**
 * Una lista nativa para barras de filtros.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.etiqueta] Nombre visible o para lectores de pantalla.
 * @param {Function} [props.icono] Componente del icono.
 * @param {Array.<object>} [props.opciones] Opciones a mostrar.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const CampoOpciones = ({ etiqueta, icono, opciones, className, ...props }) => {
  const id = useId();
  return (
    <Marco id={id} etiqueta={etiqueta} icono={icono} className={className}>
      <select id={id} data-slot="select" className={cn(CONTROL, 'cursor-pointer pr-8', icono ? 'pl-8' : 'pl-3')} {...props}>
        {opciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <CaretDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-fg-subtle" />
    </Marco>
  );
};
