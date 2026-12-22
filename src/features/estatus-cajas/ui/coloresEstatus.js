import { OBSERVACION_CAJA, UBICACION_CAJA } from "../../../entities/trailer"

const AZUL = { fondo: "var(--blue-100)", texto: "var(--blue-800)", punto: "var(--blue-500)" }
const ROJO = { fondo: "var(--red-100)", texto: "var(--red-800)", punto: "var(--red-500)" }
const VERDE = { fondo: "var(--green-100)", texto: "var(--green-800)", punto: "var(--green-500)" }
const CELESTE = { fondo: "var(--cyan-100)", texto: "var(--cyan-800)", punto: "var(--cyan-500)" }
const CAFE = { fondo: "var(--c-efe4d8)", texto: "var(--c-7c4a2d)", punto: "var(--c-8b5a3c)" }
const AMARILLO = { fondo: "var(--yellow-100)", texto: "var(--yellow-800)", punto: "var(--yellow-500)" }
const MORADO = { fondo: "var(--purple-100)", texto: "var(--purple-800)", punto: "var(--purple-500)" }

/**
 * El color de cada ubicación y cada observación, como los pidió operaciones.
 *
 * @type {Object.<string, {fondo: string, texto: string, punto: string}>}
 */
export const COLORES_ESTATUS_CAJA = {
  [UBICACION_CAJA.PENSION]: AZUL,
  [UBICACION_CAJA.PENSION_USA]: ROJO,
  [UBICACION_CAJA.RUTA_SUBIENDO]: VERDE,
  [UBICACION_CAJA.RUTA_BAJANDO]: CELESTE,
  [UBICACION_CAJA.TALLER]: CAFE,
  [UBICACION_CAJA.MANTENIMIENTO]: AMARILLO,
  [UBICACION_CAJA.AGENCIA_ADUANAL]: MORADO,
  [OBSERVACION_CAJA.CARGADA]: VERDE,
  [OBSERVACION_CAJA.VACIA]: AMARILLO,
  [OBSERVACION_CAJA.CARGANDO]: AZUL,
  [OBSERVACION_CAJA.DESCARGANDO]: CELESTE,
}
