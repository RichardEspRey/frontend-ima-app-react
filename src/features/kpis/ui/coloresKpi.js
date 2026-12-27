import { ESTADO_MES_KPI as ESTADO_MES } from "../../../entities/kpi"
import { COLOR } from "../../../shared/ui"

/**
 * El color de cada estado de mes: la barra, el texto, el dibujo de `Estado` y su etiqueta.
 *
 * Lo comparten la tarjeta, la mini gráfica del Gestor y Mi perfil.
 *
 * @readonly
 * @type {Object.<string, {barra: string, texto: string, forma: string, tono: (string|undefined), etiqueta: string}>}
 */
export const COLORES_ESTADO_KPI = Object.freeze({
  [ESTADO_MES.CUMPLE]: { barra: "#22c55e", texto: COLOR.EXITO, forma: "listo", etiqueta: "Meta cumplida" },
  [ESTADO_MES.FALLA]: { barra: "#ef4444", texto: COLOR.PELIGRO, forma: "error", etiqueta: "Meta no cumplida" },
  [ESTADO_MES.EN_CURSO]: { barra: "#93c5fd", texto: COLOR.INFO, forma: "mitad", tono: "azul", etiqueta: "Mes en curso" },
  [ESTADO_MES.SIN_META]: { barra: COLOR.BORDE_FUERTE, texto: COLOR.APAGADO, forma: "espera", etiqueta: "Sin meta" },
})
