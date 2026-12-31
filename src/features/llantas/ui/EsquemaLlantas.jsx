import { Fragment } from "react"

import {
  ESQUEMAS, ESTADO_LLANTA, UMBRAL_MILLAS, diasDeUso, estadoLlanta, formatoFechaCambio, formatoMillas,
} from "../../../entities/tire"
import { contar } from "../../../shared/lib/plural"
import { COLOR } from "../../../shared/ui"
import { Box, Checkbox, Stack, Tooltip, Typography } from "../../../shared/ui/piezas"

const CHASIS_W = 210
const TARJETA_W = 116
const FILA_H = 118
const ANCHO_MINIMO = CHASIS_W + TARJETA_W * 4 + 80

const COLORES = {
  [ESTADO_LLANTA.EN_RANGO]: { llanta: COLOR.TINTA_CLARA, borde: COLOR.BORDE, texto: COLOR.EXITO },
  [ESTADO_LLANTA.PROXIMA]: { llanta: COLOR.AVISO, borde: COLOR.AVISO_BORDE, texto: COLOR.AVISO },
  [ESTADO_LLANTA.POR_CAMBIAR]: { llanta: COLOR.PELIGRO, borde: COLOR.PELIGRO_BORDE, texto: COLOR.PELIGRO },
  [ESTADO_LLANTA.SIN_REGISTRO]: { llanta: COLOR.APAGADO, borde: COLOR.BORDE, texto: COLOR.APAGADO },
}

const FORMA_SX = {
  cabina: { borderRadius: "36px 36px 10px 10px" },
  trasera: { borderRadius: "10px" },
  caja: { borderRadius: "8px" },
}

const NUMERO_SX = { fontVariantNumeric: "tabular-nums" }

const Llanta = ({ posicion, datos, modoCambio, marcada, onAlternar }) => (
  <Stack
    component={modoCambio ? "label" : "div"}
    alignItems="center"
    spacing={0.25}
    sx={{ width: 30, cursor: modoCambio ? "pointer" : "default" }}
  >
    <Box sx={{ height: 28, display: "flex", alignItems: "center" }}>
      {modoCambio && (
        <Checkbox checked={marcada} onChange={() => onAlternar(posicion)} inputProps={{ "aria-label": `Llanta L${posicion}` }} />
      )}
    </Box>
    <Tooltip title={`L${posicion} · ${formatoMillas(datos?.millas)} · ${formatoFechaCambio(datos?.fecha)}`}>
      <Box
        sx={{
          width: 26, height: 66, borderRadius: "5px", bgcolor: COLORES[estadoLlanta(datos)].llanta,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: COLOR.BLANCO, fontSize: "0.75rem", fontWeight: 600,
          outline: marcada ? `3px solid ${COLOR.ACCION}` : "none", outlineOffset: "2px",
        }}
      >
        {posicion}
      </Box>
    </Tooltip>
  </Stack>
)

const TarjetaLlanta = ({ posicion, datos, marcada }) => {
  const color = COLORES[estadoLlanta(datos)]
  const dias = diasDeUso(datos?.fecha)
  return (
    <Box
      sx={{
        width: TARJETA_W, p: 1, bgcolor: COLOR.BLANCO, borderRadius: "8px",
        border: `1px solid ${marcada ? COLOR.ACCION : color.borde}`,
      }}
    >
      <Typography sx={{ fontWeight: 600, fontSize: "0.8125rem", color: COLOR.TINTA }}>L{posicion}</Typography>
      <Typography sx={{ ...NUMERO_SX, fontSize: "0.8125rem", fontWeight: 600, color: color.texto }}>{formatoMillas(datos?.millas)}</Typography>
      <Typography sx={{ ...NUMERO_SX, fontSize: "0.75rem", color: COLOR.TEXTO_SUAVE }}>{formatoFechaCambio(datos?.fecha)}</Typography>
      <Typography sx={{ ...NUMERO_SX, fontSize: "0.75rem", color: COLOR.APAGADO }}>{dias === null ? "Sin registro" : `${contar(dias, "día")} de uso`}</Typography>
      {datos?.marca && <Typography noWrap title={datos.marca} sx={{ fontSize: "0.75rem", color: COLOR.APAGADO }}>{datos.marca}</Typography>}
    </Box>
  )
}

const Segmento = ({ segmento, llantas, modoCambio, seleccion, onAlternar }) => {
  const relleno = segmento.relleno ?? 0
  const alturas = [...(relleno ? [`${relleno}px`] : []), ...segmento.ejes.map(() => `${FILA_H}px`)]
  const de = (p) => ({ posicion: p, datos: llantas?.[p], marcada: seleccion.includes(p) })
  const tarjetas = (posiciones) => posiciones.map((p) => <TarjetaLlanta key={p} {...de(p)} />)
  const ruedas = (posiciones) => (
    <Stack direction="row" spacing={0.5} sx={{ position: "relative" }}>
      {posiciones.map((p) => <Llanta key={p} {...de(p)} modoCambio={modoCambio} onAlternar={onAlternar} />)}
    </Stack>
  )

  return (
    <Box sx={{ display: "grid", columnGap: 2, gridTemplateColumns: `1fr ${CHASIS_W}px 1fr`, gridTemplateRows: alturas.join(" ") }}>
      <Box sx={{ gridColumn: 2, gridRow: `1 / span ${alturas.length}`, bgcolor: COLOR.RELLENO, border: `1px solid ${COLOR.BORDE_FUERTE}`, ...FORMA_SX[segmento.forma] }} />
      {segmento.ejes.map((eje, i) => {
        const fila = i + (relleno ? 2 : 1)
        return (
          <Fragment key={eje.nombre}>
            <Stack direction="row" spacing={1} justifyContent="flex-end" alignItems="center" sx={{ gridColumn: 1, gridRow: fila }}>
              {tarjetas(eje.izq)}
            </Stack>
            <Box sx={{ gridColumn: 2, gridRow: fila, position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", px: 1 }}>
              <Box sx={{ position: "absolute", left: 24, right: 24, top: "50%", mt: "14px", height: 4, bgcolor: "var(--fg-faint)", borderRadius: "2px" }} />
              {ruedas(eje.izq)}
              <Typography sx={{ position: "relative", fontSize: "0.75rem", fontWeight: 600, color: COLOR.APAGADO, mt: "-24px" }}>{eje.nombre}</Typography>
              {ruedas(eje.der)}
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ gridColumn: 3, gridRow: fila }}>
              {tarjetas(eje.der)}
            </Stack>
          </Fragment>
        )
      })}
    </Box>
  )
}

const LEYENDA = [
  [ESTADO_LLANTA.EN_RANGO, `Menos de ${formatoMillas(UMBRAL_MILLAS.ALERTA)}`],
  [ESTADO_LLANTA.PROXIMA, `Desde ${formatoMillas(UMBRAL_MILLAS.ALERTA)}`],
  [ESTADO_LLANTA.POR_CAMBIAR, `Desde ${formatoMillas(UMBRAL_MILLAS.CRITICO)}`],
  [ESTADO_LLANTA.SIN_REGISTRO, "Sin registro"],
]

/**
 * El dibujo de la unidad vista desde arriba, con los datos de cada llanta a su lado.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.unidad La unidad con sus llantas.
 * @param {boolean} [props.modoCambio] Si se están eligiendo llantas; muestra las casillas.
 * @param {Array.<number>} props.seleccion Las posiciones elegidas.
 * @param {Function} props.onAlternar Recibe la posición que se marcó o desmarcó.
 * @returns {object} El dibujo renderizado.
 */
export const EsquemaLlantas = ({ unidad, modoCambio, seleccion, onAlternar }) => (
  <Box sx={{ minWidth: ANCHO_MINIMO, pt: 2 }}>
    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
      {["Lado del conductor", "Frente", "Lado del copiloto"].map((texto) => (
        <Typography key={texto} sx={{ fontSize: "0.8125rem", fontWeight: 600, color: COLOR.TEXTO_SUAVE }}>{texto}</Typography>
      ))}
    </Stack>
    <Stack spacing={2.5}>
      {ESQUEMAS[unidad.tipo].segmentos.map((segmento) => (
        <Segmento key={segmento.forma} segmento={segmento} llantas={unidad.llantas} modoCambio={modoCambio} seleccion={seleccion} onAlternar={onAlternar} />
      ))}
    </Stack>
    <Stack direction="row" spacing={2} flexWrap="wrap" justifyContent="center" mt={3}>
      {LEYENDA.map(([estado, texto]) => (
        <Stack key={estado} direction="row" spacing={0.75} alignItems="center">
          <Box sx={{ width: 10, height: 18, borderRadius: "3px", bgcolor: COLORES[estado].llanta }} />
          <Typography sx={{ fontSize: "0.75rem", color: COLOR.TEXTO_SUAVE }}>{texto}</Typography>
        </Stack>
      ))}
    </Stack>
  </Box>
)
