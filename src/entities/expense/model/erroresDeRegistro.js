import { problemaDeNumero, valorNumerico } from '../../../shared/lib/numeros';

const problemaDe = ({ tipo, obligatorio }, valor, permiteCero) => {
  if (String(valor ?? '').trim() === '') return obligatorio ? 'Este dato es obligatorio.' : null;
  if (tipo !== 'number') return null;
  const ilegible = problemaDeNumero(valor);
  if (ilegible) return ilegible;
  const minimo = permiteCero ? valorNumerico(valor) >= 0 : valorNumerico(valor) > 0;
  return obligatorio && !minimo ? 'Escribe un número mayor a 0.' : null;
};

/**
 * Revisa un gasto de viaje o una carga de diesel y dice qué está mal en cada campo.
 *
 * El alta manual de diesel acepta ceros y la edición no: siempre ha sido así.
 *
 * @param {Array.<object>} campos Los campos del descriptor, con su `tipo` y si son obligatorios.
 * @param {object} valores Lo capturado, por la clave de cada campo.
 * @param {object} [opciones] Ajustes de la revisión.
 * @param {boolean} [opciones.permiteCero] Si un dato obligatorio puede valer cero.
 * @returns {{campos: object, total: number}} El mensaje de cada campo y cuántos hay.
 */
export const erroresDeRegistro = (campos, valores, { permiteCero = false } = {}) => {
  const mensajes = Object.fromEntries(campos.map((campo) => [campo.clave, problemaDe(campo, valores?.[campo.clave], permiteCero)]));
  return { campos: mensajes, total: Object.values(mensajes).filter(Boolean).length };
};
