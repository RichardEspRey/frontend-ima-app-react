import { BORDE, COLOR, RADIO, RELLENO_PANTALLA, SOMBRA, TIPO } from "./tokens"

/**
 * El contenedor de una pantalla completa. No lleva relleno: el margen lo pone
 * `DashboardLayout`, y si la pantalla pone otro se suman.
 *
 * @readonly
 */
export const PAGE_SHELL_SX = { p: 0 }

/**
 * La etiqueta pequeña que rotula una sección.
 *
 * @readonly
 */
export const SECTION_LABEL_SX = {
  ...TIPO.ETIQUETA,
  color: COLOR.TENUE,
}

/**
 * El rótulo que iba sobre el título. Ya no se muestra: la ruta del encabezado
 * dice lo mismo («Gastos › Administrador gastos»).
 *
 * @readonly
 */
export const PAGE_OVERLINE_SX = { display: "none" }

/** @readonly */
export const PAGE_TITLE_SX = { mt: 0 }

/** @readonly */
export const CARD_SX = {
  p: 2,
  borderRadius: `${RADIO.NORMAL}px`,
  border: BORDE,
}

/** @readonly */
export const DIALOG_PAPER_SX = { borderRadius: `${RADIO.GRANDE}px`, overflow: "hidden" }

/** @readonly */
export const DIALOG_TITLE_SX = {
  bgcolor: COLOR.BLANCO,
  borderBottom: BORDE,
  px: RELLENO_PANTALLA,
  py: 2.5,
}

/** @readonly */
export const DIALOG_CONTENT_SX = {
  bgcolor: COLOR.LIENZO,
  p: RELLENO_PANTALLA,
}

/** @readonly */
export const DIALOG_ACTIONS_SX = {
  px: RELLENO_PANTALLA,
  py: 2.5,
  bgcolor: COLOR.BLANCO,
  borderTop: BORDE,
  gap: 1,
}

/** @readonly */
export const SECTION_ICON_SX = { color: COLOR.APAGADO }

/** @readonly */
export const SECTION_TITLE_SX = { fontWeight: 600, color: COLOR.TINTA }

/** @readonly */
export const HEADER_ROW_SX = {
  bgcolor: COLOR.CABECERA,
  borderBottom: BORDE,
}

/** @readonly */
export const HEADER_CELL_SX = {
  ...TIPO.CABECERA_TABLA,
  color: COLOR.APAGADO,
  whiteSpace: "nowrap",
  borderBottom: BORDE,
}

/** @readonly */
export const TABLE_CONTAINER_SX = {
  border: BORDE,
  borderRadius: `${RADIO.NORMAL}px`,
  overflowX: "auto",
  bgcolor: COLOR.BLANCO,
}

/** @readonly */
export const PAGINATION_BOX_SX = {
  bgcolor: COLOR.BLANCO,
  border: BORDE,
  borderTop: "none",
  borderBottomLeftRadius: RADIO.NORMAL,
  borderBottomRightRadius: RADIO.NORMAL,
}

/** @readonly */
export const PAGINATION_SX = {
  color: COLOR.TEXTO_SUAVE,
  ".ImaTablePagination-selectLabel, .ImaTablePagination-displayedRows": {
    fontSize: "0.8rem",
  },
}

/** @readonly */
export const TABS_WRAPPER_SX = {
  mb: 2.5,
  display: "inline-flex",
  maxWidth: "100%",
  bgcolor: COLOR.RELLENO,
  borderRadius: `${RADIO.NORMAL}px`,
  p: "3px",
}

/** @readonly */
export const TAB_SX = {
  minHeight: 32,
  minWidth: 0,
  px: 1.75,
  py: 0.5,
  borderRadius: `${RADIO.CONTROL}px`,
  fontWeight: 600,
  fontSize: "0.8125rem",
  color: COLOR.TEXTO_SUAVE,
  transition: "background-color 0.15s, color 0.15s",
  "&:hover": { color: COLOR.TINTA },
  "&.Ima-selected": { color: COLOR.TINTA },
  "&.Ima-selected::before": {
    content: '""', position: "absolute", inset: 0, zIndex: -1, borderRadius: "inherit", bgcolor: COLOR.BLANCO, boxShadow: SOMBRA.TARJETA,
  },
}

/** @readonly */
export const CHIP_SX = {
  height: 22,
  fontSize: "0.75rem",
  fontWeight: 600,
}

/** @readonly */
export const CHIP_OK_SX = {
  ...CHIP_SX,
  bgcolor: COLOR.EXITO_FONDO,
  color: COLOR.EXITO,
  border: `1px solid ${COLOR.EXITO_BORDE}`,
}

/** @readonly */
export const CHIP_DANGER_SX = {
  ...CHIP_SX,
  bgcolor: COLOR.PELIGRO_FONDO,
  color: COLOR.PELIGRO,
  border: `1px solid ${COLOR.PELIGRO_BORDE}`,
}

/**
 * Un chip de aviso, para lo que no está mal pero pide atención.
 *
 * @readonly
 */
export const CHIP_WARN_SX = {
  ...CHIP_SX,
  bgcolor: COLOR.AVISO_FONDO,
  color: COLOR.AVISO,
  border: `1px solid ${COLOR.AVISO_BORDE}`,
}

/**
 * Un chip informativo, sin carga de bueno ni malo.
 *
 * @readonly
 */
export const CHIP_INFO_SX = {
  ...CHIP_SX,
  bgcolor: COLOR.INFO_FONDO,
  color: COLOR.INFO,
  border: `1px solid ${COLOR.INFO_BORDE}`,
}

/**
 * Un chip para un dato sin carga, como un país o una moneda.
 *
 * @readonly
 */
export const CHIP_ARCHIVO_SX = {
  ...CHIP_SX,
  bgcolor: COLOR.BLANCO,
  color: COLOR.TEXTO,
  border: `1px solid ${COLOR.BORDE_FUERTE}`,
  "& .ImaChip-icon": { color: COLOR.TEXTO_SUAVE },
}

export const CHIP_NEUTRO_SX = {
  ...CHIP_SX,
  bgcolor: COLOR.LIENZO,
  color: COLOR.TEXTO_SUAVE,
  border: BORDE,
}

/** @readonly */
export const ICON_BTN_SX = {
  border: BORDE,
  bgcolor: COLOR.BLANCO,
  color: COLOR.TEXTO_SUAVE,
  "&:hover": { bgcolor: COLOR.LIENZO, borderColor: COLOR.BORDE_FUERTE },
}

/** @readonly */
export const CELL_STRONG_SX = { color: COLOR.TINTA, fontWeight: 600 }

/** @readonly */
export const CELL_SX = { color: COLOR.TEXTO }

/** @readonly */
export const CELL_MUTED_SX = { color: COLOR.TEXTO_SUAVE }

/**
 * El botón principal de una pantalla: el único azul lleno.
 *
 * @readonly
 */
export const DARK_BTN_SX = {
  bgcolor: COLOR.ACCION,
  color: COLOR.SOBRE_COLOR,
  fontWeight: 600,
  boxShadow: SOMBRA.NINGUNA,
  "&:hover": { bgcolor: COLOR.ACCION_HOVER, boxShadow: SOMBRA.NINGUNA },
  "&:active": { bgcolor: "var(--accion-activa)" },
}

/** @readonly */
export const GHOST_BTN_SX = {
  bgcolor: COLOR.BLANCO,
  borderColor: COLOR.BORDE_FUERTE,
  color: COLOR.TEXTO,
  fontWeight: 600,
}

/** @readonly */
export const INPUT_SX = { borderRadius: `${RADIO.CONTROL}px` }
