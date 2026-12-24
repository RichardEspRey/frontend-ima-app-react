import SelectBase, { mergeStyles } from 'react-select';
import CreatableBase from 'react-select/creatable';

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
};

const juntar = (styles) => (styles ? mergeStyles(ESTILOS, styles) : ESTILOS);

export const Select = ({ styles, ...props }) => <SelectBase {...props} theme={conTema} styles={juntar(styles)} />;

export const CreatableSelect = ({ styles, ...props }) => <CreatableBase {...props} theme={conTema} styles={juntar(styles)} />;
