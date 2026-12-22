/**
 * Un texto sin acentos ni mayúsculas, para comparar.
 *
 * @param {*} valor El texto.
 * @returns {string} El texto normalizado.
 */
export const normalizarTexto = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
