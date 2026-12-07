import { Box } from "@mui/material"
import { formatoCalificacion } from "../lib/calificacion"
import { ESCALA_RADAR, puntosRadar, verticeRadar } from "../lib/radar"
import { COLOR } from "./tokens"

const TAMANO = 340
const CENTRO = TAMANO / 2
const RADIO = 108
const ACENTO = COLOR.INFO

function anclaTexto(x) {
  if (Math.abs(x - CENTRO) < 4) return "middle"
  return x > CENTRO ? "start" : "end"
}

/**
 * Gráfica de radar con puntas que se pueden tocar.
 *
 * Funciona con tres ejes o más; el primero va arriba y los demás en el sentido del
 * reloj. Cada anillo es un nivel de la escala. Tocar una punta la selecciona;
 * tocarla otra vez la suelta.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array.<{clave: (string|number), etiqueta: string, valor: ?number}>} props.ejes Los ejes.
 * @param {{min: number, max: number}} [props.escala] Los extremos de la escala.
 * @param {(string|number|null)} [props.seleccionado] La clave de la punta elegida.
 * @param {Function} [props.onSeleccionar] Recibe la clave elegida, o `null` al soltarla.
 * @param {string} [props.etiqueta] Descripción para lectores de pantalla.
 * @returns {?object} La gráfica, o nada si hay menos de tres ejes.
 */
export function GraficaRadar({ ejes = [], escala = ESCALA_RADAR, seleccionado = null, onSeleccionar, etiqueta = "Gráfica de radar" }) {
  if (ejes.length < 3) return null

  const niveles = []
  for (let n = escala.min + 1; n <= escala.max; n += 1) niveles.push(n)
  const radioDeNivel = (nivel) => ((nivel - escala.min) / (escala.max - escala.min)) * RADIO
  const anillo = (nivel) =>
    ejes.map((_, i) => verticeRadar(i, ejes.length, radioDeNivel(nivel), CENTRO)).map((p) => `${p.x},${p.y}`).join(" ")

  const puntos = puntosRadar(ejes, RADIO, CENTRO, escala)

  return (
    <Box sx={{ width: "100%", maxWidth: TAMANO, mx: "auto" }}>
      <svg viewBox={`0 0 ${TAMANO} ${TAMANO}`} width="100%" role="img" aria-label={etiqueta}>
        {niveles.map((nivel) => (
          <polygon
            key={nivel}
            points={anillo(nivel)}
            fill={nivel === escala.max ? COLOR.LIENZO : "none"}
            stroke={COLOR.BORDE}
            strokeWidth={1}
          />
        ))}
        {ejes.map((eje, i) => {
          const punta = verticeRadar(i, ejes.length, RADIO, CENTRO)
          return <line key={eje.clave} x1={CENTRO} y1={CENTRO} x2={punta.x} y2={punta.y} stroke={COLOR.BORDE} strokeWidth={1} />
        })}
        {niveles.map((nivel) => {
          const p = verticeRadar(0, ejes.length, radioDeNivel(nivel), CENTRO)
          return (
            <text key={nivel} x={p.x + 4} y={p.y + 3} fontSize={9} fill={COLOR.TENUE}>
              {nivel}
            </text>
          )
        })}

        <polygon
          points={puntos.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="rgba(15,23,42,0.12)"
          stroke={COLOR.TINTA}
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {puntos.map((p, i) => {
          const activo = seleccionado === p.clave
          const rotulo = verticeRadar(i, ejes.length, RADIO + 22, CENTRO)
          return (
            <g key={p.clave} onClick={() => onSeleccionar?.(activo ? null : p.clave)} style={{ cursor: onSeleccionar ? "pointer" : "default" }}>
              <circle cx={p.x} cy={p.y} r={16} fill="transparent" />
              <circle cx={p.x} cy={p.y} r={activo ? 7 : 5} fill={activo ? ACENTO : COLOR.TINTA} stroke={COLOR.BLANCO} strokeWidth={2} />
              <text x={rotulo.x} y={rotulo.y - 4} textAnchor={anclaTexto(rotulo.x)} fontSize={11} fontWeight={700} fill={activo ? ACENTO : COLOR.TEXTO}>
                {p.etiqueta}
              </text>
              <text x={rotulo.x} y={rotulo.y + 10} textAnchor={anclaTexto(rotulo.x)} fontSize={11} fill={activo ? ACENTO : COLOR.APAGADO}>
                {formatoCalificacion(p.valor)}
              </text>
            </g>
          )
        })}
      </svg>
    </Box>
  )
}
