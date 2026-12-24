import { Children, Fragment, cloneElement, isValidElement, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Popover } from 'radix-ui';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { MinusIcon } from '@phosphor-icons/react/dist/csr/Minus';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { cn } from '../clases';
import { Pieza } from './base';
import { MenuItem, PanelOpciones } from './capas';
import { CampoContexto, ListaOpciones } from './contextos';
import { claseSx } from './estilo';

const encadenar = (...fns) => (e, ...resto) => fns.forEach((f) => f?.(e, ...resto));

const unirRefs = (...refs) => (nodo) => refs.forEach((r) => {
  if (typeof r === 'function') r(nodo);
  else if (r) r.current = nodo;
});

/**
 * La etiqueta de un campo.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.required] Si es obligatorio.
 * @param {object} props.children Contenido.
 * @param {string} [props.htmlFor] Id del control al que nombra.
 * @param {string} [props.id] Identificador.
 * @returns {object} La pieza.
 */
export const InputLabel = ({ required, children, htmlFor, id, ...props }) => {
  const campo = useContext(CampoContexto);
  return (
    <Pieza como="label" id={id || campo?.etiquetaId} htmlFor={htmlFor || campo?.id} base="ImaInputLabel-root" {...props}>
      {children}
      {required && <span className="ImaInputLabel-asterisk"> *</span>}
    </Pieza>
  );
};

/**
 * Un adorno dentro del campo.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {string} [props.position] Lado en el que va.
 * @returns {object} La pieza.
 */
export const InputAdornment = ({ position, ...props }) => <Pieza base={cn('ImaInputAdornment-root', `lado-${position}`)} {...props} />;

/**
 * Agrupa una etiqueta con su control.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {boolean} [props.fullWidth] Si ocupa todo el ancho.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {boolean} [props.error] Si se marca con error.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const FormControl = ({ fullWidth = false, size = 'medium', disabled = false, error = false, children, ...props }) => {
  const id = useId();
  return (
    <CampoContexto.Provider value={{ id, etiquetaId: `${id}-etiqueta`, size, disabled, error }}>
      <Pieza base={cn('ImaFormControl-root', fullWidth && 'completo')} {...props}>{children}</Pieza>
    </CampoContexto.Provider>
  );
};

const aplanarHijos = (hijos) => Children.toArray(hijos).flatMap((h) => (isValidElement(h) && h.type === Fragment ? aplanarHijos(h.props.children) : [h]));

const mismoValor = (a, b) => a === b || (a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b));

/**
 * Una lista desplegable de MenuItem.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {*} [props.value] Valor actual.
 * @param {*} [props.defaultValue] Valor inicial cuando no se controla.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @param {string} [props.name] Nombre del campo.
 * @param {boolean} [props.displayEmpty] Si renderValue también pinta el valor vacío.
 * @param {Function} [props.renderValue] Cómo pintar el valor elegido.
 * @param {string} [props.placeholder] Texto cuando está vacío.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {boolean} [props.error] Si se marca con error.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {boolean} [props.fullWidth] Si ocupa todo el ancho.
 * @param {boolean} [props.required] Si es obligatorio.
 * @param {boolean} [props.multiple] Si admite varias opciones.
 * @param {object} [props.startAdornment] Adorno antes del valor.
 * @param {string} [props.labelId] Id de la etiqueta que lo nombra.
 * @param {object} [props.inputProps] Propiedades del control nativo.
 * @param {string} [props.id] Identificador.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @param {Function} [props.onOpen] Se llama al abrir.
 * @param {Function} [props.onClose] Qué hacer al cerrar.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const Select = ({
  value, defaultValue, onChange, name, displayEmpty, renderValue, placeholder = 'Seleccionar', disabled, error, size, fullWidth = false, required = false, multiple = false,
  startAdornment, labelId, inputProps, id, sx, className, onOpen, onClose, children, ...props
}) => {
  const campo = useContext(CampoContexto);
  const [abierto, setAbierto] = useState(false);
  const [propio, setPropio] = useState(defaultValue ?? '');
  const actual = value === undefined ? propio : value;
  const apagado = disabled ?? campo?.disabled ?? false;
  const opciones = aplanarHijos(children).filter((h) => isValidElement(h) && h.type === MenuItem);
  const activo = (v) => (multiple ? Array.isArray(actual) && actual.some((a) => mismoValor(a, v)) : mismoValor(actual, v));
  const elegidas = opciones.filter((o) => activo(o.props.value));
  const vacio = actual === '' || actual === null || actual === undefined || (Array.isArray(actual) && actual.length === 0);

  const cambiarAbierto = (v) => {
    if (apagado) return;
    setAbierto(v);
    if (v) onOpen?.();
    else onClose?.();
  };

  const elegir = (nuevo) => {
    const siguiente = multiple ? (activo(nuevo) ? actual.filter((a) => !mismoValor(a, nuevo)) : [...(actual || []), nuevo]) : nuevo;
    if (!multiple) cambiarAbierto(false);
    if (!multiple && siguiente === actual) return;
    setPropio(siguiente);
    const target = { value: siguiente, name };
    onChange?.({ target, currentTarget: target, preventDefault: () => {}, stopPropagation: () => {} });
  };

  let contenido;
  if (renderValue && (!vacio || displayEmpty)) contenido = renderValue(actual);
  else if (elegidas.length > 0) contenido = elegidas.map((o, i) => <Fragment key={o.key ?? i}>{i > 0 && ', '}{o.props.children}</Fragment>);

  return (
    <Popover.Root open={abierto} onOpenChange={cambiarAbierto}>
      <Popover.Trigger asChild>
        <Pieza
          como="button"
          type="button"
          data-slot="select"
          role="combobox"
          id={id || campo?.id}
          aria-labelledby={labelId}
          aria-haspopup="listbox"
          aria-expanded={abierto}
          aria-invalid={error || campo?.error || undefined}
          aria-label={inputProps?.['aria-label']}
          disabled={apagado}
          onKeyDown={(e) => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); cambiarAbierto(true); } }}
          base={cn('ImaInputBase-root ImaOutlinedInput-root ImaSelect-root', `medida-${size ?? campo?.size ?? 'medium'}`, fullWidth && 'completo', (error || campo?.error) && 'Ima-error', apagado && 'Ima-disabled')}
          className={className}
          sx={sx}
          {...props}
        >
          {startAdornment}
          <span className={cn('ImaSelect-select', !contenido && 'sin-valor')}>{contenido || placeholder}</span>
          <CaretDownIcon className="ImaSelect-icon" />
          {required && <input aria-hidden="true" tabIndex={-1} required className="ImaSelect-nativo" value={vacio ? '' : '1'} onChange={() => {}} />}
        </Pieza>
      </Popover.Trigger>
      <PanelOpciones className="ancho-del-campo" aria-multiselectable={multiple || undefined}>
        <ListaOpciones.Provider value={{ activo, elegir }}>{children}</ListaOpciones.Provider>
      </PanelOpciones>
    </Popover.Root>
  );
};

const abrirCalendario = (e) => {
  if (!['date', 'month', 'week', 'time', 'datetime-local'].includes(e.currentTarget.type) || e.currentTarget.readOnly) return;
  try {
    e.currentTarget.showPicker?.();
  } catch {
    e.currentTarget.focus();
  }
};

/**
 * Un campo con su etiqueta arriba y su ayuda abajo.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.label] Texto visible.
 * @param {*} [props.value] Valor actual.
 * @param {*} [props.defaultValue] Valor inicial cuando no se controla.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @param {Function} [props.onFocus] Se llama al recibir el foco.
 * @param {Function} [props.onBlur] Se llama al perder el foco.
 * @param {Function} [props.onKeyDown] Se llama al bajar una tecla.
 * @param {Function} [props.onKeyUp] Se llama al soltar una tecla.
 * @param {Function} [props.onPaste] Se llama al pegar.
 * @param {string} [props.name] Nombre del campo.
 * @param {string} [props.type] Tipo del campo nativo.
 * @param {string} [props.placeholder] Texto cuando está vacío.
 * @param {object} [props.helperText] Ayuda o error debajo del campo.
 * @param {boolean} [props.error] Si se marca con error.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {boolean} [props.required] Si es obligatorio.
 * @param {boolean} [props.readOnly] Si solo se puede leer.
 * @param {boolean} [props.select] Si es una lista de opciones.
 * @param {boolean} [props.multiline] Si admite varias líneas.
 * @param {number} [props.rows] Renglones visibles.
 * @param {number} [props.minRows] Renglones mínimos.
 * @param {boolean} [props.fullWidth] Si ocupa todo el ancho.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {boolean} [props.autoFocus] Si toma el foco al aparecer.
 * @param {string} [props.autoComplete] Autocompletado del navegador.
 * @param {string} [props.id] Identificador.
 * @param {object} [props.inputRef] Referencia al control nativo.
 * @param {object} [props.InputProps] Propiedades del marco del campo.
 * @param {object} [props.inputProps] Propiedades del control nativo.
 * @param {object} [props.InputLabelProps] Propiedades de la etiqueta.
 * @param {object} [props.SelectProps] Propiedades de la lista.
 * @param {object} [props.FormHelperTextProps] Propiedades de la ayuda.
 * @param {object} [props.slotProps] Propiedades por parte de la pieza.
 * @param {string} [props.margin] Margen exterior: dense o normal.
 * @param {string} [props.className] Clases adicionales.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {object} props.children Contenido.
 * @returns {object} La pieza.
 */
export const TextField = ({
  label, value, defaultValue, onChange, onFocus, onBlur, onKeyDown, onKeyUp, onPaste, name, type = 'text', placeholder, helperText, error = false, disabled = false, required = false, readOnly,
  select = false, multiline = false, rows, minRows, fullWidth = false, size = 'medium', autoFocus, autoComplete, id, inputRef,
  InputProps, inputProps, InputLabelProps, SelectProps, FormHelperTextProps, slotProps, margin, className, sx, children, ...props
}) => {
  const generado = useId();
  const propioId = id || generado;
  const marco = { ...InputProps, ...slotProps?.input };
  const nativo = { ...inputProps, ...marco.inputProps, ...slotProps?.htmlInput };
  const etiqueta = { ...InputLabelProps, ...slotProps?.inputLabel };
  const { startAdornment, endAdornment, sx: sxMarco, className: claseMarco, ref: refMarco, readOnly: soloLeer, inputProps: _i, ...restoMarco } = marco;
  const { className: claseNativa, ref: refNativa, onChange: cambioNativo, onFocus: focoNativo, onBlur: salidaNativa, onKeyDown: teclaNativa, ...restoNativo } = nativo;
  const Control = multiline ? 'textarea' : 'input';

  const control = select ? (
    <Select
      id={propioId} name={name} value={value} defaultValue={defaultValue} onChange={onChange} disabled={disabled} error={error} required={required} size={size} fullWidth
      startAdornment={startAdornment} placeholder={placeholder} sx={sxMarco} inputProps={nativo} onFocus={onFocus} onBlur={onBlur} {...SelectProps} {...slotProps?.select}
    >
      {children}
    </Select>
  ) : (
    <Pieza
      base={cn('ImaInputBase-root ImaOutlinedInput-root', `medida-${size}`, multiline && 'varias-lineas', error && 'Ima-error', disabled && 'Ima-disabled')}
      className={claseMarco}
      sx={sxMarco}
      ref={refMarco}
      onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); e.currentTarget.querySelector('input,textarea')?.focus(); } }}
      {...restoMarco}
    >
      {startAdornment}
      <Control
        id={propioId}
        data-slot="input"
        ref={unirRefs(refNativa, inputRef)}
        name={name}
        type={multiline ? undefined : type}
        value={value}
        defaultValue={defaultValue}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        readOnly={readOnly ?? soloLeer}
        autoFocus={autoFocus}
        autoComplete={autoComplete ?? 'off'}
        rows={multiline ? rows ?? minRows ?? 2 : undefined}
        aria-invalid={error || undefined}
        aria-describedby={helperText ? `${propioId}-ayuda` : undefined}
        className={cn('ImaInputBase-input', claseNativa)}
        onChange={encadenar(cambioNativo, onChange)}
        onFocus={encadenar(focoNativo, onFocus)}
        onBlur={encadenar(salidaNativa, onBlur)}
        onKeyDown={encadenar(teclaNativa, onKeyDown)}
        onKeyUp={onKeyUp}
        onPaste={onPaste}
        onClick={abrirCalendario}
        {...restoNativo}
      />
      {endAdornment}
    </Pieza>
  );

  return (
    <Pieza base={cn('ImaTextField-root ImaFormControl-root', fullWidth && 'completo', margin && `margen-${margin}`)} className={className} sx={sx} {...props}>
      {label && (
        <label htmlFor={propioId} className={cn('ImaInputLabel-root', claseSx(etiqueta.sx))}>
          {label}
          {required && <span className="ImaInputLabel-asterisk"> *</span>}
        </label>
      )}
      {control}
      {helperText && <p id={`${propioId}-ayuda`} className={cn('ImaFormHelperText-root', error && 'Ima-error', claseSx(FormHelperTextProps?.sx))}>{helperText}</p>}
    </Pieza>
  );
};

const nombreDe = (o) => (o === null || o === undefined ? '' : typeof o === 'object' ? o.label ?? '' : String(o));
const plano = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/**
 * Un campo que busca entre opciones.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {Array} [props.options] Opciones disponibles.
 * @param {*} [props.value] Valor actual.
 * @param {*} [props.defaultValue] Valor inicial cuando no se controla.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @param {string} [props.inputValue] Texto escrito, si se controla.
 * @param {Function} [props.onInputChange] Recibe el evento, el texto y el motivo.
 * @param {Function} [props.getOptionLabel] Texto de cada opción.
 * @param {Function} [props.isOptionEqualToValue] Compara una opción con el valor.
 * @param {Function} [props.renderInput] Pinta el campo con los parámetros recibidos.
 * @param {Function} [props.renderOption] Pinta una opción.
 * @param {Function} [props.groupBy] Da el título del grupo de cada opción; vienen ya ordenadas por grupo.
 * @param {Function} [props.filterOptions] Filtra las opciones con lo escrito.
 * @param {boolean} [props.freeSolo] Si acepta texto que no está en la lista.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {boolean} [props.loading] Si está trabajando.
 * @param {string} [props.loadingText] Texto mientras cargan las opciones.
 * @param {string} [props.noOptionsText] Texto cuando nada coincide.
 * @param {boolean} [props.disableClearable] Si no se puede vaciar.
 * @param {boolean} [props.fullWidth] Si ocupa todo el ancho.
 * @param {(string|number|object)} [props.size] Tamaño.
 * @param {string} [props.id] Identificador.
 * @param {object} [props.sx] Estilos puntuales.
 * @param {string} [props.className] Clases adicionales.
 * @returns {object} La pieza.
 */
export const Autocomplete = ({
  options = [], value, defaultValue = null, onChange, inputValue, onInputChange, getOptionLabel = nombreDe, isOptionEqualToValue = (a, b) => a === b, renderInput, renderOption, groupBy, filterOptions,
  freeSolo = false, disabled = false, loading = false, loadingText = 'Cargando…', noOptionsText = 'Sin resultados', disableClearable = false, fullWidth = false, size = 'medium', id, sx, className, ...props
}) => {
  const generado = useId();
  const baseId = id || generado;
  const raiz = useRef(null);
  const [propio, setPropio] = useState(defaultValue);
  const actual = value === undefined ? propio : value;
  const etiqueta = (o) => (o === null || o === undefined ? '' : String(getOptionLabel(o) ?? ''));
  const [textoPropio, setTextoPropio] = useState(() => etiqueta(actual));
  const texto = inputValue === undefined ? textoPropio : inputValue ?? '';
  const [abierto, setAbierto] = useState(false);
  const [escribio, setEscribio] = useState(false);
  const [indice, setIndice] = useState(-1);
  const nombreActual = etiqueta(actual);
  const previo = useRef(nombreActual);

  const escribir = (e, t, motivo) => {
    if (t === texto) return;
    setTextoPropio(t);
    onInputChange?.(e, t, motivo);
  };

  useEffect(() => {
    if (previo.current === nombreActual) return;
    previo.current = nombreActual;
    escribir(null, nombreActual, 'reset');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nombreActual]);

  const visibles = useMemo(() => {
    if (filterOptions) return filterOptions(options, { inputValue: escribio ? texto : '', getOptionLabel: etiqueta });
    const buscado = escribio ? plano(texto) : '';
    return buscado ? options.filter((o) => plano(etiqueta(o)).includes(buscado)) : options;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options, texto, escribio, filterOptions]);

  const mostrar = abierto && !disabled && (visibles.length > 0 || (!freeSolo) || loading);
  const enPantalla = useRef(visibles);
  if (mostrar) enPantalla.current = visibles;
  const lista = enPantalla.current;
  const elegida = (o) => actual !== null && actual !== undefined && actual !== '' && isOptionEqualToValue(o, actual);

  useEffect(() => {
    if (indice >= 0) document.getElementById(`${baseId}-op-${indice}`)?.scrollIntoView({ block: 'nearest' });
  }, [indice, baseId]);

  const abrir = () => { if (!abierto) { setAbierto(true); setEscribio(false); setIndice(-1); } };
  const cerrar = () => { setAbierto(false); setIndice(-1); };

  const tomar = (e, opcion, motivo = 'selectOption') => {
    const nombre = etiqueta(opcion);
    escribir(e, nombre, motivo === 'clear' ? 'clear' : 'selectOption');
    previo.current = nombre;
    setPropio(opcion);
    onChange?.(e, opcion, motivo);
    setEscribio(false);
    if (motivo !== 'clear') cerrar();
  };

  const alEscribir = (e) => {
    const t = e.target.value;
    setAbierto(true);
    setEscribio(true);
    setIndice(-1);
    escribir(e, t, 'input');
    if (t === '' && !disableClearable && actual !== null && actual !== undefined && actual !== '') {
      previo.current = '';
      setPropio(null);
      onChange?.(e, null, 'clear');
    }
  };

  const alTeclear = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!abierto) { abrir(); return; }
      if (visibles.length === 0) return;
      const paso = e.key === 'ArrowDown' ? 1 : -1;
      setIndice((i) => (i < 0 && paso < 0 ? visibles.length - 1 : (i + paso + visibles.length) % visibles.length));
    } else if (e.key === 'Enter') {
      if (mostrar && indice >= 0 && visibles[indice] !== undefined) {
        e.preventDefault();
        tomar(e, visibles[indice]);
      } else if (freeSolo && texto !== '' && texto !== nombreActual) {
        e.preventDefault();
        tomar(e, texto, 'createOption');
      }
    } else if (e.key === 'Escape' && mostrar) {
      e.preventDefault();
      cerrar();
    }
  };

  const alSalir = (e) => {
    cerrar();
    if (!freeSolo && texto !== nombreActual) escribir(e, nombreActual, 'blur');
    setEscribio(false);
  };

  const params = {
    id: baseId,
    disabled,
    fullWidth: true,
    size,
    InputLabelProps: {},
    InputProps: {
      startAdornment: undefined,
      endAdornment: (
        <span className="ImaAutocomplete-endAdornment">
          {texto && !disabled && !disableClearable && (
            <button type="button" tabIndex={-1} data-slot="button" aria-label="Limpiar" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { tomar(e, null, 'clear'); raiz.current?.querySelector('input')?.focus(); }}><XIcon /></button>
          )}
          {!freeSolo && (
            <button type="button" tabIndex={-1} data-slot="button" aria-label="Ver opciones" disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => { if (abierto) cerrar(); else { raiz.current?.querySelector('input')?.focus(); abrir(); } }}><CaretDownIcon /></button>
          )}
        </span>
      ),
    },
    inputProps: {
      role: 'combobox',
      autoComplete: 'off',
      'aria-expanded': mostrar,
      'aria-controls': `${baseId}-lista`,
      'aria-autocomplete': 'list',
      'aria-activedescendant': indice >= 0 ? `${baseId}-op-${indice}` : undefined,
      value: texto,
      onChange: alEscribir,
      onKeyDown: alTeclear,
      onBlur: alSalir,
      onMouseDown: () => abrir(),
    },
  };

  return (
    <Popover.Root open={mostrar}>
      <Popover.Anchor asChild>
        <Pieza ref={raiz} base={cn('ImaAutocomplete-root', fullWidth && 'completo')} className={className} sx={sx} {...props}>{renderInput(params)}</Pieza>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          role="listbox"
          id={`${baseId}-lista`}
          sideOffset={4}
          collisionPadding={8}
          align="start"
          className="ImaMenu-paper ancho-del-campo panel-suave"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => e.stopPropagation()}
        >
          {lista.length === 0 && <div className="ImaAutocomplete-noOptions">{loading ? loadingText : noOptionsText}</div>}
          {lista.map((o, i) => {
            const propsOpcion = {
              id: `${baseId}-op-${i}`,
              role: 'option',
              'aria-selected': elegida(o),
              className: cn('ImaMenuItem-root', elegida(o) && 'Ima-selected', i === indice && 'resaltada'),
              onMouseMove: () => setIndice(i),
              onClick: (e) => tomar(e, o),
            };
            const llave = `${etiqueta(o)}-${i}`;
            if (renderOption) return <Fragment key={llave}>{renderOption(propsOpcion, o, { selected: elegida(o), index: i, inputValue: texto })}</Fragment>;
            const grupo = groupBy?.(o);
            const abreGrupo = grupo && (i === 0 || groupBy(lista[i - 1]) !== grupo);
            return (
              <Fragment key={llave}>
                {abreGrupo && <li role="presentation" className="ImaAutocomplete-grupo">{grupo}</li>}
                <li {...propsOpcion}>{etiqueta(o)}</li>
              </Fragment>
            );
          })}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

const Interruptor = ({ clase, checked, defaultChecked, onChange, disabled = false, size = 'medium', inputProps, slotProps, indeterminate = false, name, value, tabIndex, required, className, sx, children, ...props }) => {
  const nativo = useRef(null);
  useEffect(() => { if (nativo.current) nativo.current.indeterminate = indeterminate; }, [indeterminate]);
  return (
    <Pieza como="span" base={cn(clase, `medida-${size}`, disabled && 'Ima-disabled')} className={className} sx={sx} {...props}>
      <input
        ref={nativo}
        type="checkbox"
        data-slot="input"
        role={clase.startsWith('ImaSwitch') ? 'switch' : undefined}
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={(e) => onChange?.(e, e.target.checked)}
        disabled={disabled}
        name={name}
        value={value}
        tabIndex={tabIndex}
        required={required}
        {...inputProps}
        {...slotProps?.input}
      />
      {children}
    </Pieza>
  );
};

/**
 * Un interruptor.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const Switch = (props) => <Interruptor clase="ImaSwitch-root" {...props}><span className="ImaSwitch-track"><span className="ImaSwitch-thumb" /></span></Interruptor>;

/**
 * Una casilla.
 *
 * @param {object} props Propiedades de la pieza.
 * @returns {object} La pieza.
 */
export const Checkbox = (props) => (
  <Interruptor clase="ImaCheckbox-root" {...props}>
    <span className="ImaCheckbox-caja">{props.indeterminate ? <MinusIcon weight="bold" /> : <CheckIcon weight="bold" />}</span>
  </Interruptor>
);

/**
 * Une una casilla o interruptor con su texto.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {object} [props.control] Casilla o interruptor.
 * @param {object} [props.label] Texto visible.
 * @param {string} [props.labelPlacement] Lado del texto.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {boolean} [props.checked] Si está marcado.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @param {*} [props.value] Valor actual.
 * @param {string} [props.name] Nombre del campo.
 * @returns {object} La pieza.
 */
export const FormControlLabel = ({ control, label, labelPlacement = 'end', disabled, checked, onChange, value, name, ...props }) => {
  const extra = Object.fromEntries(Object.entries({ disabled, checked, onChange, value, name }).filter(([k, v]) => v !== undefined && control.props[k] === undefined));
  return (
    <Pieza como="label" base={cn('ImaFormControlLabel-root', `etiqueta-${labelPlacement}`, (disabled || control.props.disabled) && 'Ima-disabled')} {...props}>
      {cloneElement(control, extra)}
      <span className="ImaFormControlLabel-label">{label}</span>
    </Pieza>
  );
};

/**
 * Un control deslizante.
 *
 * @param {object} props Propiedades de la pieza.
 * @param {*} [props.value] Valor actual.
 * @param {number} [props.min] Valor mínimo.
 * @param {number} [props.max] Tope.
 * @param {number} [props.step] Tamaño del paso.
 * @param {Function} [props.onChange] Recibe el evento y el valor nuevo.
 * @param {Function} [props.onChangeCommitted] Se llama al soltar.
 * @param {boolean} [props.disabled] Si está apagado.
 * @param {string} props."aria-label" Nombre para lectores de pantalla.
 * @returns {object} La pieza.
 */
export const Slider = ({ value, min = 0, max = 100, step = 1, onChange, onChangeCommitted, disabled, 'aria-label': nombre, ...props }) => (
  <Pieza base="ImaSlider-root" {...props}>
    <input
      type="range" data-slot="input" aria-label={nombre} min={min} max={max} step={step} value={value} disabled={disabled}
      style={{ '--avance': `${((Number(value) - min) / (max - min || 1)) * 100}%` }}
      onChange={(e) => onChange?.(e, Number(e.target.value))}
      onPointerUp={(e) => onChangeCommitted?.(e, Number(e.currentTarget.value))}
      onKeyUp={(e) => onChangeCommitted?.(e, Number(e.currentTarget.value))}
    />
  </Pieza>
);
