import { useMemo } from 'react';
import SelectBase, { mergeStyles } from 'react-select';
import CreatableBase from 'react-select/creatable';
import { anotarReciente, useRecientes } from '@/utils/recientes';

const COLORES = {
  primary: 'var(--accion)',
  primary75: 'var(--marca-texto)',
  primary50: 'var(--surface-4)',
  primary25: 'var(--surface-3)',
  danger: 'var(--red-700)',
  dangerLight: 'var(--red-50)',
  neutral0: 'var(--surface)',
  neutral5: 'var(--surface-2)',
  neutral10: 'var(--surface-3)',
  neutral20: 'var(--line-strong)',
  neutral30: 'var(--fg-faint)',
  neutral40: 'var(--fg-subtle)',
  neutral50: 'var(--fg-subtle)',
  neutral60: 'var(--fg-muted)',
  neutral70: 'var(--fg-2)',
  neutral80: 'var(--fg)',
  neutral90: 'var(--fg)',
};

const conTema = (tema) => ({ ...tema, colors: { ...tema.colors, ...COLORES } });

const ESTILOS = {
  menu: (base) => ({ ...base, color: 'var(--fg-2)', border: '1px solid var(--line)' }),
  option: (base, { isSelected, isDisabled }) => ({
    ...base,
    color: isDisabled ? 'var(--fg-faint)' : isSelected ? '#fff' : 'var(--fg-2)',
  }),
  groupHeading: (base) => ({ ...base, color: 'var(--fg-subtle)', fontSize: '0.6875rem', fontWeight: 600, textTransform: 'none' }),
};

const SIN_OPCIONES = [];

const juntar = (styles) => (styles ? mergeStyles(ESTILOS, styles) : ESTILOS);

const igual = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

const useOpciones = ({ recientes: lista, options = SIN_OPCIONES, onChange }) => {
  const { recientes, resto } = useRecientes(lista, options);
  const agrupadas = useMemo(
    () => (recientes.length > 0 ? [{ label: 'Recientes', options: recientes }, { label: 'Todos', options: resto }] : options),
    [recientes, resto, options]
  );
  const alCambiar = (elegida, accion) => {
    if (lista && accion?.action === 'select-option') anotarReciente(lista, elegida?.value);
    onChange?.(elegida, accion);
  };
  return { options: agrupadas, onChange: alCambiar };
};

export const Select = ({ styles, recientes, ...props }) => {
  const opciones = useOpciones({ ...props, recientes });
  return <SelectBase {...props} {...opciones} theme={conTema} styles={juntar(styles)} />;
};

export const CreatableSelect = ({ styles, recientes, ...props }) => {
  const opciones = useOpciones({ ...props, recientes });
  const sePuedeCrear = (texto) => Boolean(texto.trim()) && !(props.options ?? SIN_OPCIONES).some((o) => igual(o.label, texto) || igual(o.value, texto));
  return <CreatableBase isValidNewOption={sePuedeCrear} {...props} {...opciones} theme={conTema} styles={juntar(styles)} />;
};
