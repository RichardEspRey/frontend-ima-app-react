/**
 * Una cantidad con su nombre en singular o en plural: «1 viaje», «3 viajes».
 *
 * @param {(number|string)} cantidad Cuántos hay.
 * @param {string} uno El nombre en singular.
 * @param {string} [varios] El plural, si no basta con añadir una «s».
 * @returns {string} La cantidad con su nombre.
 */
export const contar = (cantidad, uno, varios = `${uno}s`) => `${cantidad} ${Number(cantidad) === 1 ? uno : varios}`
