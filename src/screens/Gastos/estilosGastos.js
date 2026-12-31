export {
  SECTION_LABEL_SX,
  CARD_SX,
  HEADER_ROW_SX,
  HEADER_CELL_SX,
  TABLE_CONTAINER_SX,
  DARK_BTN_SX,
  GHOST_BTN_SX,
  INPUT_SX,
} from '../../styles/estilosTabla';

export const customSelectStyles = {
  dropdownIndicator: (base) => ({ ...base, padding: 7 }),
  clearIndicator: (base) => ({ ...base, padding: 7 }),
  control: (provided, state) => ({
    ...provided,
    minHeight: 36,
    borderRadius: 8,
    fontSize: '0.9rem',
    backgroundColor: 'var(--surface)',
    borderColor: state.isFocused ? 'var(--marca-texto)' : state.selectProps['aria-invalid'] ? 'var(--red-600)' : 'var(--line-strong)',
    boxShadow: state.isFocused ? '0 0 0 1px var(--marca-texto)' : 'none',
    '&:hover': { borderColor: state.isFocused ? 'var(--marca-texto)' : 'var(--line-strong)' },
  }),
  placeholder: (provided) => ({ ...provided, color: 'var(--fg-subtle)' }),
  menu: (provided) => ({ ...provided, zIndex: 9999, borderRadius: 8, overflow: 'hidden' }),
  option: (provided, state) => ({
    ...provided,
    fontSize: '0.9rem',
    backgroundColor: state.isSelected ? 'var(--accion)' : state.isFocused ? 'var(--surface-3)' : 'var(--surface)',
    color: state.isSelected ? '#fff' : 'var(--fg-2)',
  }),
};

export const DATEPICKER_CSS = `
  .expense-datepicker {
    padding: 0 12px;
    border: 1px solid var(--line-strong);
    border-radius: 8px;
    width: 100%;
    font-size: 0.9rem;
    color: var(--fg-2);
    box-sizing: border-box;
    height: 36px;
    background: var(--surface);
    transition: border-color .15s, box-shadow .15s;
  }
  .expense-datepicker[aria-invalid="true"] { border-color: var(--red-600); }
  .expense-datepicker:focus {
    border-color: var(--marca-texto);
    box-shadow: 0 0 0 1px var(--marca-texto);
    outline: none;
  }
  .expense-datepicker-wrapper { width: 100%; display: block; }
  .expense-datepicker-popper { z-index: 20; }
`;

export const money = (v) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(v || 0));

export const moneyMXN = (v) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(v || 0));
