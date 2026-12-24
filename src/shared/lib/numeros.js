const ADORNOS = /[\s$]|mxn|usd/gi;
const CON_MILES = /^-?\d{1,3}(,\d{3})+(\.\d*)?$/;
const SIN_MILES = /^-?(\d+\.?\d*|\.\d+)$/;

/**
 * Lee un número como lo escribe la gente: `$1,250.50`, `1250.5` o ` 1 250 `.
 *
 * Una coma que no separa miles —`1250,50`— no se adivina: podrían ser centavos o un
 * millar a medio escribir, y en dinero equivocarse cuesta más que preguntar.
 *
 * @param {*} texto Lo escrito.
 * @returns {(string|null)} El número listo para guardar, cadena vacía si no hay nada, o `null` si no se entiende.
 */
export const leerNumero = (texto) => {
  const limpio = String(texto ?? '').replace(ADORNOS, '');
  if (!limpio) return '';
  if (!CON_MILES.test(limpio) && !SIN_MILES.test(limpio)) return null;
  return limpio.replaceAll(',', '').replace(/\.$/, '').replace(/^(-?)\./, '$10.');
};

/**
 * El valor de lo escrito para hacer cuentas; lo que no se entiende vale cero.
 *
 * @param {*} texto Lo escrito.
 * @returns {number} El valor.
 */
export const valorNumerico = (texto) => Number(leerNumero(texto)) || 0;

/**
 * Pone comas de miles y completa los decimales, sin redondear lo capturado.
 *
 * @param {*} valor El número.
 * @param {number} [decimales] Cuántos decimales mostrar como mínimo.
 * @returns {string} El texto; si no es un número, lo mismo que llegó.
 */
export const formatearNumero = (valor, decimales = 0) => {
  const leido = leerNumero(valor);
  if (!leido) return String(valor ?? '');
  const [entero, fraccion = ''] = leido.split('.');
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const completa = fraccion.padEnd(decimales, '0');
  return completa ? `${conMiles}.${completa}` : conMiles;
};

/**
 * Qué decir cuando un número no se entiende.
 *
 * @param {*} texto Lo escrito.
 * @returns {(string|null)} El mensaje, o `null` si está bien o vacío.
 */
export const problemaDeNumero = (texto) => {
  if (leerNumero(texto) !== null) return null;
  return String(texto).includes(',') ? 'Usa punto, no coma: 1250.50' : 'Escribe solo números, por ejemplo 1250.50';
};
