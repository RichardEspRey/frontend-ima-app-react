import { Chip, Tooltip } from "./piezas"
import { StarRounded as StarRoundedIcon } from "./iconos"
import { BASE_CALIFICACION, formatoCalificacion, nivelCalificacion } from "../lib/calificacion"
import { COLOR } from "./tokens"

const COLORES = {
  excelente: { fondo: COLOR.EXITO_FONDO, texto: COLOR.EXITO, borde: COLOR.EXITO_BORDE },
  bien: { fondo: "var(--lime-50)", texto: "var(--lime-700)", borde: "var(--lime-200)" },
  regular: { fondo: COLOR.AVISO_FONDO, texto: COLOR.AVISO, borde: COLOR.AVISO_BORDE },
  mal: { fondo: COLOR.PELIGRO_FONDO, texto: COLOR.PELIGRO, borde: COLOR.PELIGRO_BORDE },
  sin: { fondo: COLOR.LIENZO, texto: COLOR.TENUE, borde: COLOR.BORDE },
}

/**
 * Una calificación con estrella, coloreada por tramo.
 *
 * Con `onClick` se vuelve un botón (por ejemplo, para abrir el detalle); sin
 * calificación dice «Sin calificar» y no responde al clic.
 *
 * @param {object} props Propiedades del componente.
 * @param {?number} [props.valor] La calificación.
 * @param {number} [props.base] Sobre cuánto se califica.
 * @param {number} [props.cantidad] De cuántas evaluaciones sale; se muestra entre paréntesis.
 * @param {Function} [props.onClick] Qué hacer al tocarlo.
 * @returns {object} El chip.
 */
export function ChipCalificacion({ valor, base = BASE_CALIFICACION, cantidad, onClick }) {
  const colores = COLORES[nivelCalificacion(valor, base)]
  const hay = valor !== null && valor !== undefined
  const clicable = Boolean(onClick) && hay

  const chip = (
    <Chip
      size="small"
      icon={<StarRoundedIcon sx={{ color: `${colores.texto} !important`, fontSize: 18 }} />}
      label={hay ? `${formatoCalificacion(valor)}${cantidad ? ` (${cantidad})` : ""}` : "Sin calificar"}
      onClick={clicable ? onClick : undefined}
      sx={{
        bgcolor: colores.fondo,
        color: colores.texto,
        border: `1px solid ${colores.borde}`,
        fontWeight: 600,
        fontVariantNumeric: "tabular-nums",
        cursor: clicable ? "pointer" : "default",
      }}
    />
  )

  if (!clicable) return chip

  return (
    <Tooltip arrow title={`Calificación sobre ${base}${cantidad ? ` · últimas ${cantidad} evaluaciones` : ""}. Clic para ver el detalle.`}>
      {chip}
    </Tooltip>
  )
}
