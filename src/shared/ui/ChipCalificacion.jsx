import { Tooltip } from "./piezas"
import { StarRounded as StarRoundedIcon } from "./iconos"
import { BASE_CALIFICACION, formatoCalificacion, nivelCalificacion } from "../lib/calificacion"
import { cn } from "./clases"

const COLORES = {
  excelente: "var(--estatus-completed)",
  bien: "var(--estatus-completed)",
  regular: "var(--estatus-in-transit)",
  mal: "var(--estatus-cancelled)",
  sin: "var(--fg-faint)",
}

/**
 * Una calificación con estrella, con la estrella del color de su tramo.
 *
 * Con `onClick` se vuelve un botón (por ejemplo, para abrir el detalle); sin
 * calificación dice «Sin calificar» y no responde al clic.
 *
 * @param {object} props Propiedades del componente.
 * @param {?number} [props.valor] La calificación.
 * @param {number} [props.base] Sobre cuánto se califica.
 * @param {number} [props.cantidad] De cuántas evaluaciones sale; se muestra entre paréntesis.
 * @param {Function} [props.onClick] Qué hacer al tocarlo.
 * @returns {object} La calificación.
 */
export function ChipCalificacion({ valor, base = BASE_CALIFICACION, cantidad, onClick }) {
  const hay = valor !== null && valor !== undefined
  const clicable = Boolean(onClick) && hay
  const Pieza = clicable ? "button" : "span"

  const nota = (
    <Pieza
      type={clicable ? "button" : undefined}
      onClick={clicable ? onClick : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 font-medium whitespace-nowrap tabular-nums",
        hay ? "text-fg" : "text-fg-muted",
        clicable && "cursor-pointer underline-offset-4 hover:underline"
      )}
    >
      <StarRoundedIcon sx={{ color: COLORES[nivelCalificacion(valor, base)], fontSize: 18 }} />
      {hay ? formatoCalificacion(valor) : "Sin calificar"}
      {hay && Boolean(cantidad) && <span className="font-normal text-fg-muted">({cantidad})</span>}
    </Pieza>
  )

  if (!clicable) return nota

  return (
    <Tooltip arrow title={`Calificación sobre ${base}${cantidad ? ` · últimas ${cantidad} evaluaciones` : ""}. Clic para ver el detalle.`}>
      {nota}
    </Tooltip>
  )
}
