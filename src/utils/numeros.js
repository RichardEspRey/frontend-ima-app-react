const ADORNOS = /[\s$]|mxn|usd/gi;
const CON_MILES = /^-?\d{1,3}(,\d{3})+(\.\d*)?$/;
const SIN_MILES = /^-?(\d+\.?\d*|\.\d+)$/;

export const leerNumero = (texto) => {
  const limpio = String(texto ?? '').replace(ADORNOS, '');
  if (!limpio) return '';
  if (!CON_MILES.test(limpio) && !SIN_MILES.test(limpio)) return null;
  return limpio.replaceAll(',', '').replace(/\.$/, '').replace(/^(-?)\./, '$10.');
};

export const valorNumerico = (texto) => Number(leerNumero(texto)) || 0;

export const formatearNumero = (valor, decimales = 0) => {
  const leido = leerNumero(valor);
  if (!leido) return String(valor ?? '');
  const [entero, fraccion = ''] = leido.split('.');
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const completa = fraccion.padEnd(decimales, '0');
  return completa ? `${conMiles}.${completa}` : conMiles;
};

export const problemaDeNumero = (texto) => {
  if (leerNumero(texto) !== null) return null;
  return String(texto).includes(',') ? 'Usa punto, no coma: 1250.50' : 'Escribe solo números, por ejemplo 1250.50';
};
