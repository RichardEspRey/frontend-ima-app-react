import { createTheme } from '@mui/material/styles';

export const LLAVE_TEMA = 'ima-tema';

const CLARO = {
  primary: { main: '#1554e3', dark: '#1047c4', light: '#4f7ff0', contrastText: '#ffffff' },
  secondary: { main: '#4f5b6e', contrastText: '#ffffff' },
  success: { main: '#16803c', dark: '#12692f', light: '#16a34a', contrastText: '#ffffff' },
  warning: { main: '#b45309', dark: '#92400e', light: '#d97706', contrastText: '#ffffff' },
  error: { main: '#c62828', dark: '#a81f1f', light: '#dc2626', contrastText: '#ffffff' },
  info: { main: '#1d64c9', dark: '#174f9f', light: '#2563eb', contrastText: '#ffffff' },
  text: { primary: '#10192b', secondary: '#4f5b6e', disabled: '#8a95a6' },
  background: { default: '#f4f6f9', paper: '#ffffff' },
  divider: '#e1e5eb',
};

const OSCURO = {
  primary: { main: '#86abff', dark: '#6b97fb', light: '#a9c3ff', contrastText: '#0d131f' },
  secondary: { main: '#a2aec0', contrastText: '#0d131f' },
  success: { main: '#5fcb80', dark: '#46b369', light: '#86dba0', contrastText: '#0d131f' },
  warning: { main: '#f3b550', dark: '#dc9c34', light: '#f8cd85', contrastText: '#0d131f' },
  error: { main: '#ff8f89', dark: '#ec7670', light: '#ffb3ae', contrastText: '#0d131f' },
  info: { main: '#7dbbff', dark: '#5fa5f0', light: '#a5d0ff', contrastText: '#0d131f' },
  text: { primary: '#e9edf5', secondary: '#a2aec0', disabled: '#667489' },
  background: { default: '#0d131f', paper: '#141c2b' },
  divider: '#263246',
};

const FUENTE = '"IMA Sofia", "Segoe UI", system-ui, sans-serif';
const ANILLO = '0 0 0 3px var(--anillo)';
const ENFOQUE = { '&.Mui-focusVisible': { boxShadow: ANILLO } };
const TRANSICION = 'background-color .15s, border-color .15s, color .15s, box-shadow .15s';

const relleno = (fondo, encima, activo) => ({
  backgroundColor: fondo,
  color: '#fff',
  '&:hover': { backgroundColor: encima },
  '&:active': { backgroundColor: activo ?? encima },
});

export const temaMui = createTheme({
  cssVariables: { colorSchemeSelector: '[data-theme="%s"]' },
  colorSchemes: { light: { palette: CLARO }, dark: { palette: OSCURO } },
  shape: { borderRadius: 3 },
  typography: {
    fontFamily: FUENTE,
    fontSize: 13.5,
    fontWeightMedium: 550,
    fontWeightBold: 650,
    h1: { fontSize: '2rem', fontWeight: 650, lineHeight: 1.2, letterSpacing: '-0.02em' },
    h2: { fontSize: '1.75rem', fontWeight: 650, lineHeight: 1.2, letterSpacing: '-0.02em' },
    h3: { fontSize: '1.625rem', fontWeight: 650, lineHeight: 1.25, letterSpacing: '-0.02em' },
    h4: { fontSize: '1.5rem', fontWeight: 650, lineHeight: 1.25, letterSpacing: '-0.015em' },
    h5: { fontSize: '1.25rem', fontWeight: 650, lineHeight: 1.3, letterSpacing: '-0.01em' },
    h6: { fontSize: '1rem', fontWeight: 650, lineHeight: 1.4, letterSpacing: '-0.005em' },
    subtitle1: { fontSize: '0.9375rem', fontWeight: 600, lineHeight: 1.45, letterSpacing: 0 },
    subtitle2: { fontSize: '0.8125rem', fontWeight: 600, lineHeight: 1.5, letterSpacing: 0 },
    body1: { fontSize: '0.875rem', lineHeight: 1.55, letterSpacing: 0 },
    body2: { fontSize: '0.8125rem', lineHeight: 1.55, letterSpacing: 0 },
    caption: { fontSize: '0.75rem', lineHeight: 1.45, letterSpacing: 0 },
    overline: { fontSize: '0.75rem', fontWeight: 600, lineHeight: 1.5, letterSpacing: 0, textTransform: 'none' },
    button: { fontSize: '0.8125rem', fontWeight: 600, letterSpacing: 0, textTransform: 'none' },
  },
  components: {
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 36, padding: '0 14px', borderRadius: 6, lineHeight: 1.2, transition: TRANSICION, ...ENFOQUE,
          '& .MuiButton-startIcon > *:nth-of-type(1), & .MuiButton-endIcon > *:nth-of-type(1)': { fontSize: 17 },
          variants: [
            { props: { size: 'small' }, style: { minHeight: 30, padding: '0 10px', fontSize: '0.78rem' } },
            { props: { size: 'large' }, style: { minHeight: 42, padding: '0 20px', fontSize: '0.875rem' } },
            { props: { variant: 'contained', color: 'primary' }, style: relleno('var(--accion)', 'var(--accion-hover)', 'var(--accion-activa)') },
            { props: { variant: 'contained', color: 'error' }, style: relleno('var(--peligro)', 'var(--peligro-hover)') },
            { props: { variant: 'contained', color: 'success' }, style: relleno('#16803c', '#12692f') },
            { props: { variant: 'contained', color: 'warning' }, style: relleno('#b45309', '#92400e') },
            {
              props: { variant: 'outlined' },
              style: {
                borderColor: 'var(--line-strong)', backgroundColor: 'var(--surface)',
                '&:hover': { backgroundColor: 'var(--surface-3)', borderColor: 'var(--line-strong)' },
                '&:active': { backgroundColor: 'var(--surface-4)' },
              },
            },
            { props: { variant: 'outlined', color: 'primary' }, style: { color: 'var(--fg-2)' } },
          ],
          '&.MuiButton-contained.Mui-disabled': { backgroundColor: 'var(--surface-4)', color: 'var(--fg-faint)' },
          '&.MuiButton-outlined.Mui-disabled': { borderColor: 'var(--line)', backgroundColor: 'transparent', color: 'var(--fg-faint)' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 6, transition: TRANSICION, ...ENFOQUE,
          '&:hover': { backgroundColor: 'var(--surface-3)' },
          '&:active': { backgroundColor: 'var(--surface-4)' },
          '&.Mui-disabled': { color: 'var(--fg-faint)' },
        },
      },
    },
    MuiSvgIcon: {
      styleOverrides: {
        root: {
          variants: [
            { props: { fontSize: 'medium' }, style: { fontSize: '1.25rem' } },
            { props: { fontSize: 'small' }, style: { fontSize: '1.0625rem' } },
          ],
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none' }, outlined: { borderColor: 'var(--line)' } },
    },
    MuiCard: { styleOverrides: { root: { border: '1px solid var(--line)', borderRadius: 8 } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 6, backgroundColor: 'var(--surface)', transition: TRANSICION,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--line-strong)' },
          '&:hover:not(.Mui-focused):not(.Mui-disabled):not(.Mui-error) .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--fg-faint)' },
          '&.Mui-focused': { boxShadow: ANILLO },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1, borderColor: 'var(--marca-texto)' },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--red-600)' },
          '&.Mui-disabled': { backgroundColor: 'var(--surface-3)' },
        },
        input: { '&::placeholder': { color: 'var(--fg-subtle)', opacity: 1 } },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { color: 'var(--fg-subtle)', '&.Mui-focused': { color: 'var(--marca-texto)' } } } },
    MuiInputAdornment: { styleOverrides: { root: { color: 'var(--fg-subtle)' } } },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 0, fontSize: '0.75rem' } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottomColor: 'var(--line)', padding: '11px 14px', fontSize: '0.8125rem' },
        sizeSmall: { padding: '8px 12px' },
        head: { color: 'var(--fg-subtle)', fontSize: '0.75rem', fontWeight: 600, lineHeight: 1.35 },
      },
    },
    MuiTableHead: { styleOverrides: { root: { backgroundColor: 'var(--surface-2)' } } },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: 'background-color .12s',
          '&.MuiTableRow-hover:hover': { backgroundColor: 'var(--surface-2)' },
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'var(--accion-suave)' },
        },
      },
    },
    MuiTableContainer: { styleOverrides: { root: { borderRadius: 8 } } },
    MuiTablePagination: {
      styleOverrides: {
        root: { color: 'var(--fg-muted)' },
        selectLabel: { fontSize: '0.78rem' },
        displayedRows: { fontSize: '0.78rem', fontVariantNumeric: 'tabular-nums' },
        toolbar: { minHeight: 48 },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 6, fontWeight: 600, fontSize: '0.75rem' },
        sizeSmall: { height: 22 },
        filled: { variants: [{ props: { color: 'default' }, style: { backgroundColor: 'var(--surface-3)', color: 'var(--fg-2)' } }] },
        outlined: { variants: [{ props: { color: 'default' }, style: { borderColor: 'var(--line-strong)' } }] },
      },
    },
    MuiTabs: { styleOverrides: { root: { minHeight: 40 }, indicator: { height: 2, borderRadius: 1, backgroundColor: 'var(--marca-texto)' } } },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 40, minWidth: 0, padding: '8px 14px', color: 'var(--fg-muted)', fontWeight: 600, transition: TRANSICION,
          '&:hover': { color: 'var(--fg)' },
          '&.Mui-selected': { color: 'var(--marca-texto)' },
          '&.Mui-focusVisible': { boxShadow: `inset ${ANILLO}` },
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          borderColor: 'var(--line-strong)', borderRadius: 6, color: 'var(--fg-muted)', padding: '6px 12px', ...ENFOQUE,
          '&:hover': { backgroundColor: 'var(--surface-3)' },
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'var(--accion-suave)', color: 'var(--marca-texto)' },
        },
        sizeSmall: { padding: '4px 10px', fontSize: '0.78rem' },
      },
    },
    MuiDialog: { styleOverrides: { paper: { border: '1px solid var(--line)', borderRadius: 12, boxShadow: 'var(--sombra-3)' } } },
    MuiDialogTitle: { styleOverrides: { root: { padding: '18px 24px', fontSize: '1rem', fontWeight: 650 } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '14px 24px' } } },
    MuiBackdrop: { styleOverrides: { root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgba(10, 16, 28, 0.52)' } } } },
    MuiPopover: { styleOverrides: { paper: { border: '1px solid var(--line)', borderRadius: 8, boxShadow: 'var(--sombra-2)' } } },
    MuiAutocomplete: { styleOverrides: { paper: { border: '1px solid var(--line)', borderRadius: 8, boxShadow: 'var(--sombra-2)' } } },
    MuiMenu: { styleOverrides: { list: { padding: 4 } } },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          minHeight: 34, borderRadius: 5, padding: '6px 10px', fontSize: '0.8125rem',
          '&:hover, &.Mui-focusVisible': { backgroundColor: 'var(--surface-3)' },
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'var(--accion-suave)', color: 'var(--marca-texto)' },
          '& .MuiListItemIcon-root': { minWidth: 28 },
        },
      },
    },
    MuiListItemText: { styleOverrides: { primary: { fontSize: '0.8125rem' } } },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { padding: '6px 10px', borderRadius: 6, backgroundColor: '#1d2940', color: '#f4f6fa', fontSize: '0.75rem', fontWeight: 500, lineHeight: 1.45 },
        arrow: { color: '#1d2940' },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 8, fontSize: '0.8125rem', alignItems: 'center',
          variants: [
            { props: { variant: 'standard', severity: 'error' }, style: { backgroundColor: 'var(--red-50)', color: 'var(--red-700)' } },
            { props: { variant: 'standard', severity: 'warning' }, style: { backgroundColor: 'var(--amber-50)', color: 'var(--amber-700)' } },
            { props: { variant: 'standard', severity: 'success' }, style: { backgroundColor: 'var(--green-50)', color: 'var(--green-700)' } },
            { props: { variant: 'standard', severity: 'info' }, style: { backgroundColor: 'var(--accion-suave)', color: 'var(--marca-texto)' } },
          ],
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        track: { backgroundColor: 'var(--fg-faint)', opacity: 1 },
        switchBase: { '&.Mui-checked + .MuiSwitch-track': { backgroundColor: 'var(--accion)', opacity: 1 }, '&.Mui-checked': { color: '#fff' } },
      },
    },
    MuiLinearProgress: { styleOverrides: { root: { height: 6, borderRadius: 3 } } },
    MuiSkeleton: { styleOverrides: { root: { backgroundColor: 'var(--surface-3)' } } },
  },
});
