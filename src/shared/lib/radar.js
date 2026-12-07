/**
 * La escala por omisión de un radar: 1 en el centro, 5 en la punta.
 *
 * @type {{min: number, max: number}}
 */
export const ESCALA_RADAR = { min: 1, max: 5 }

/**
 * El punto de un eje a cierta distancia del centro. El primer eje va arriba y los
 * demás siguen en el sentido del reloj, repartidos parejo.
 *
 * @param {number} indice El eje, desde cero.
 * @param {number} total Cuántos ejes hay.
 * @param {number} radio La distancia al centro.
 * @param {number} centro La coordenada del centro (el radar es cuadrado).
 * @returns {{x: number, y: number}} El punto.
 */
export function verticeRadar(indice, total, radio, centro) {
  const angulo = -Math.PI / 2 + (2 * Math.PI * indice) / total
  return { x: centro + radio * Math.cos(angulo), y: centro + radio * Math.sin(angulo) }
}

/**
 * La distancia al centro que le toca a un valor; fuera de escala se acota y sin dato queda en el centro.
 *
 * @param {?number} valor El valor.
 * @param {number} radioMaximo La distancia de la punta.
 * @param {{min: number, max: number}} [escala] Los extremos.
 * @returns {number} La distancia.
 */
export function radioDeValor(valor, radioMaximo, { min, max } = ESCALA_RADAR) {
  if (valor === null || valor === undefined || Number.isNaN(Number(valor))) return 0
  const acotado = Math.min(max, Math.max(min, Number(valor)))
  return ((acotado - min) / (max - min)) * radioMaximo
}

/**
 * Los puntos del polígono, uno por eje, conservando los datos de cada eje.
 *
 * @param {Array.<{valor: ?number}>} ejes Los ejes con su valor.
 * @param {number} radioMaximo La distancia de la punta.
 * @param {number} centro La coordenada del centro.
 * @param {{min: number, max: number}} [escala] Los extremos.
 * @returns {Array.<object>} Cada eje con `x` y `y`.
 */
export function puntosRadar(ejes, radioMaximo, centro, escala = ESCALA_RADAR) {
  return ejes.map((eje, i) => ({ ...eje, ...verticeRadar(i, ejes.length, radioDeValor(eje.valor, radioMaximo, escala), centro) }))
}
