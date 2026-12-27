export const PAGE_SHELL_SX = { p: 0 };

export const SECTION_LABEL_SX = {
  color: 'var(--fg-subtle)', fontWeight: 600, fontSize: '0.75rem',
};

export const PAGE_OVERLINE_SX = {
  display: 'none',
};

export const PAGE_TITLE_SX = { mt: 0 };

export const CARD_SX = { p: 2, borderRadius: '8px', border: '1px solid var(--line)' };

export const DIALOG_PAPER_SX = { borderRadius: '12px', overflow: 'hidden' };

export const DIALOG_TITLE_SX = {
  bgcolor: 'var(--surface)', borderBottom: '1px solid var(--line)', px: { xs: 2, md: 4 }, py: 2.5,
};

export const DIALOG_CONTENT_SX = { bgcolor: 'var(--surface-2)', p: { xs: 2, md: 4 } };

export const DIALOG_ACTIONS_SX = {
  px: { xs: 2, md: 4 }, py: 2.5, bgcolor: 'var(--surface)', borderTop: '1px solid var(--line)', gap: 1,
};

export const SECTION_ICON_SX = { color: 'var(--fg-subtle)' };

export const SECTION_TITLE_SX = { fontWeight: 600, color: 'var(--fg)' };

export const HEADER_ROW_SX = { bgcolor: 'var(--surface-2)', borderBottom: '1px solid var(--line)' };

export const HEADER_CELL_SX = {
  fontWeight: 600, color: 'var(--fg-subtle)', fontSize: '0.75rem',
  whiteSpace: 'nowrap', borderBottom: '1px solid var(--line)',
};

export const TABLE_CONTAINER_SX = {
  border: '1px solid var(--line)', borderRadius: '8px', overflowX: 'auto', bgcolor: 'var(--surface)',
};

export const PAGINATION_BOX_SX = {
  bgcolor: 'var(--surface)', border: '1px solid var(--line)', borderTop: 'none',
  borderBottomLeftRadius: 8, borderBottomRightRadius: 8,
};

export const PAGINATION_SX = {
  color: 'var(--fg-muted)',
  '.ImaTablePagination-selectLabel, .ImaTablePagination-displayedRows': { fontSize: '0.8rem' },
};

export const TABS_WRAPPER_SX = {
  mb: 2.5, display: 'inline-flex', maxWidth: '100%', bgcolor: 'var(--surface-3)', borderRadius: '8px', p: '3px',
};

export const TAB_SX = {
  minHeight: 32, minWidth: 0, px: 1.75, py: 0.5, borderRadius: '6px',
  fontWeight: 600, fontSize: '0.8125rem', textTransform: 'none',
  color: 'var(--fg-muted)', transition: 'background-color 0.15s, color 0.15s',
  '&:hover': { color: 'var(--fg)' },
  '&.Ima-selected': { color: 'var(--fg)' },
  '&.Ima-selected::before': {
    content: '""', position: 'absolute', inset: 0, zIndex: -1, borderRadius: 'inherit', bgcolor: 'var(--surface)', boxShadow: 'var(--sombra-1)',
  },
};

export const CHIP_SX = {
  height: 22, fontSize: '0.75rem', fontWeight: 600,
  textTransform: 'none',
};

export const CHIP_OK_SX = {
  ...CHIP_SX, bgcolor: 'var(--green-50)', color: 'var(--green-700)', border: '1px solid var(--green-200)',
};

export const CHIP_DANGER_SX = {
  ...CHIP_SX, bgcolor: 'var(--red-50)', color: 'var(--red-700)', border: '1px solid var(--red-200)',
};

export const CHIP_WARN_SX = {
  ...CHIP_SX, bgcolor: 'var(--amber-50)', color: 'var(--amber-700)', border: '1px solid var(--amber-200)',
};

export const CHIP_INFO_SX = {
  ...CHIP_SX, bgcolor: 'var(--blue-50)', color: 'var(--blue-700)', border: '1px solid var(--blue-200)',
};

export const CHIP_NEUTRO_SX = {
  ...CHIP_SX, bgcolor: 'var(--surface-2)', color: 'var(--fg-muted)', border: '1px solid var(--line)',
};

export const CHIP_ARCHIVO_SX = {
  ...CHIP_SX, bgcolor: 'var(--surface)', color: 'var(--fg-2)', border: '1px solid var(--line-strong)',
  '& .ImaChip-icon': { color: 'var(--fg-muted)' },
};

export const ICON_BTN_SX = {
  border: '1px solid var(--line)', bgcolor: 'var(--surface)', color: 'var(--fg-muted)',
  '&:hover': { bgcolor: 'var(--surface-2)', borderColor: 'var(--line-strong)' },
};

export const CELL_STRONG_SX = { color: 'var(--fg)', fontWeight: 600 };
export const CELL_SX = { color: 'var(--fg-2)' };
export const CELL_MUTED_SX = { color: 'var(--fg-muted)' };

export const DARK_BTN_SX = {
  bgcolor: 'var(--accion)', color: '#fff', fontWeight: 600, textTransform: 'none', boxShadow: 'none',
  '&:hover': { bgcolor: 'var(--accion-hover)', boxShadow: 'none' },
  '&:active': { bgcolor: 'var(--accion-activa)' },
};

export const GHOST_BTN_SX = {
  bgcolor: 'var(--surface)', borderColor: 'var(--line-strong)', color: 'var(--fg-2)',
  fontWeight: 600, textTransform: 'none',
};

export const INPUT_SX = { borderRadius: '6px' };
