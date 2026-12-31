import { problemaDeNumero, valorNumerico } from './numeros';

const problemaDe = ({ numero, obligatorio }, valor, permiteCero) => {
  if (String(valor ?? '').trim() === '') return obligatorio ? 'Este dato es obligatorio.' : null;
  if (!numero) return null;
  const ilegible = problemaDeNumero(valor);
  if (ilegible) return ilegible;
  const minimo = permiteCero ? valorNumerico(valor) >= 0 : valorNumerico(valor) > 0;
  return obligatorio && !minimo ? 'Escribe un número mayor a 0.' : null;
};

export const erroresDeRegistro = (reglas, valores, { permiteCero = false } = {}) => {
  const campos = Object.fromEntries(reglas.map((regla) => [regla.clave, problemaDe(regla, valores[regla.clave], permiteCero)]));
  return { campos, total: Object.values(campos).filter(Boolean).length };
};

export const REGLAS_DIESEL = [
  { clave: 'odometro', numero: true, obligatorio: true },
  { clave: 'galones', numero: true, obligatorio: true },
  { clave: 'monto', numero: true, obligatorio: true },
  { clave: 'fleetone', numero: true },
];

export const REGLAS_GASTO_DE_VIAJE = [
  { clave: 'tipo_gasto', obligatorio: true },
  { clave: 'monto', numero: true, obligatorio: true },
];
