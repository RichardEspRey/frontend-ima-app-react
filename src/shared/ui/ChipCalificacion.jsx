import { Box, Chip, Tooltip, Typography } from "@mui/material"
import StarRoundedIcon from "@mui/icons-material/StarRounded"
import { formatoCalificacion, nivelCalificacion } from "../lib/calificacion"
import { COLOR } from "./tokens"

const COLORES = {
  excelente: { fondo: COLOR.EXITO_FONDO, texto: COLOR.EXITO, borde: COLOR.EXITO_BORDE },
  bien: { fondo: "#f7fee7", texto: "#4d7c0f", borde: "#d9f99d" },
  regular: { fondo: COLOR.AVISO_FONDO, texto: COLOR.AVISO, borde: COLOR.AVISO_BORDE },
  mal: { fondo: COLOR.PELIGRO_FONDO, texto: COLOR.PELIGRO, borde: COLOR.PELIGRO_BORDE },
  sin: { fondo: COLOR.LIENZO, texto: COLOR.TENUE, borde: COLOR.BORDE },
}

/**
 * Una calificación de 1 a 5 con estrella, coloreada por tramo.
 *
 * Al pasar el mouse muestra el desglose, si lo hay (por ejemplo, el promedio por
 * categoría de las encuestas).
 *
 * @param {object} props Propiedades del componente.
 * @param {?number} [props.promedio] El promedio; sin él dice «Sin calificar».
 * @param {number} [props.respuestas] De cuántas respuestas sale.
 * @param {Array.<{etiqueta: string, promedio: number}>} [props.desglose] Promedios parciales.
 * @returns {object} El chip.
 */
export function ChipCalificacion({ promedio, respuestas, desglose = [] }) {
  const colores = COLORES[nivelCalificacion(promedio)]
  const hay = promedio !== null && promedio !== undefined

  const chip = (
    <Chip
      size="small"
      icon={<StarRoundedIcon sx={{ color: `${colores.texto} !important`, fontSize: 18 }} />}
      label={hay ? `${formatoCalificacion(promedio)}${respuestas ? ` (${respuestas})` : ""}` : "Sin calificar"}
      sx={{
        bgcolor: colores.fondo,
        color: colores.texto,
        border: `1px solid ${colores.borde}`,
        fontWeight: 700,
        fontVariantNumeric: "tabular-nums",
      }}
    />
  )

  if (desglose.length === 0) return chip

  return (
    <Tooltip
      arrow
      title={
        <Box sx={{ py: 0.5 }}>
          {desglose.map((parte) => (
            <Typography key={parte.etiqueta} variant="caption" display="block">
              {parte.etiqueta}: <b>{formatoCalificacion(parte.promedio)}</b>
            </Typography>
          ))}
          {respuestas ? (
            <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.8 }}>
              {respuestas} respuesta(s)
            </Typography>
          ) : null}
        </Box>
      }
    >
      {chip}
    </Tooltip>
  )
}
