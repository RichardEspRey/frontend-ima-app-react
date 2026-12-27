import { NIVEL_RENDIMIENTO } from "../../../entities/autonomy"
import { COLOR } from "../../../shared/ui/tokens"

/**
 * El dibujo de `Estado` con que se pinta cada nivel de rendimiento.
 *
 * @type {Object.<string, string>}
 */
export const FORMA_NIVEL = {
  [NIVEL_RENDIMIENTO.BUENO]: "bien",
  [NIVEL_RENDIMIENTO.REGULAR]: "alerta",
  [NIVEL_RENDIMIENTO.BAJO]: "error",
  [NIVEL_RENDIMIENTO.SIN_DATO]: "espera",
}

const COLORES = {
  [NIVEL_RENDIMIENTO.BUENO]: COLOR.EXITO,
  [NIVEL_RENDIMIENTO.REGULAR]: COLOR.AVISO,
  [NIVEL_RENDIMIENTO.BAJO]: COLOR.PELIGRO,
}

/**
 * El color de texto para un nivel de rendimiento.
 *
 * @param {string} nivel Uno de `NIVEL_RENDIMIENTO`.
 * @returns {string} El color.
 */
export const colorTexto = (nivel) => COLORES[nivel] ?? COLOR.TENUE
