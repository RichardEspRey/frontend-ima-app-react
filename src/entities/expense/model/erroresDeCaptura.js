import { problemaDeFechas } from '../../../shared/lib/fechas';
import { problemaDeNumero, valorNumerico } from '../../../shared/lib/numeros';
import { faltaSubcategoria } from './gastos';

const deRenglon = (renglon) => ({
  subcategoria: faltaSubcategoria(renglon) ? 'Elige la subcategoría.' : null,
  precio: problemaDeNumero(renglon.price),
  cantidad: problemaDeNumero(renglon.quantity),
});

/**
 * Revisa un gasto nuevo y dice qué está mal en cada campo.
 *
 * @param {object} gasto Lo capturado.
 * @param {(string|undefined)} gasto.pais `MX` o `US`.
 * @param {*} gasto.fechaTicket La fecha del ticket.
 * @param {*} gasto.fechaContable La fecha contable.
 * @param {*} gasto.montoOriginal El monto en la moneda del país.
 * @param {*} gasto.tipoCambio Pesos por dólar.
 * @param {Array.<object>} gasto.renglones Los conceptos.
 * @param {(string|null)} [gasto.faltaOrden] Lo que le falta a la orden de servicio.
 * @param {Date} [hoy] Con qué día comparar las fechas.
 * @returns {{campos: object, renglones: object, total: number}} El mensaje de cada campo, los de cada renglón por su id, y cuántos hay.
 */
export const erroresDeCaptura = ({ pais, fechaTicket, fechaContable, montoOriginal, tipoCambio, renglones, faltaOrden = null }, hoy = new Date()) => {
  const enPesos = pais === 'MX';
  const faltaTipoCambio = enPesos && valorNumerico(montoOriginal) > 0 && !(valorNumerico(tipoCambio) > 0);
  const campos = {
    pais: pais ? null : 'Elige el país.',
    fechaTicket: problemaDeFechas([{ etiqueta: 'fecha del ticket', fecha: fechaTicket }], hoy)?.texto ?? null,
    fechaContable: problemaDeFechas([{ etiqueta: 'fecha contable', fecha: fechaContable }], hoy)?.texto ?? null,
    montoOriginal: problemaDeNumero(montoOriginal),
    tipoCambio: enPesos ? problemaDeNumero(tipoCambio) ?? (faltaTipoCambio ? 'Escribe el tipo de cambio.' : null) : null,
    conceptos: renglones.length === 0 ? 'Agrega al menos un concepto.' : null,
    orden: faltaOrden,
  };
  const porRenglon = Object.fromEntries(renglones.map((renglon) => [renglon.id, deRenglon(renglon)]));
  const total = [campos, ...Object.values(porRenglon)].flatMap(Object.values).filter(Boolean).length;
  return { campos, renglones: porRenglon, total };
};

/**
 * Revisa un gasto que se está corrigiendo y dice qué está mal en cada campo.
 *
 * Pide menos que el alta: hay gastos viejos sin país o sin subcategoría que se tienen
 * que poder corregir. En pesos el tipo de cambio sí es obligatorio siempre.
 *
 * @param {object} gasto Lo capturado.
 * @param {(string|undefined)} gasto.pais `MX` o `US`.
 * @param {*} gasto.fecha La fecha del gasto.
 * @param {*} gasto.montoOriginal El monto en la moneda del país.
 * @param {*} gasto.tipoCambio Pesos por dólar.
 * @param {*} gasto.total El total en dólares.
 * @param {Array.<object>} gasto.renglones Los conceptos.
 * @param {Date} [hoy] Con qué día comparar la fecha.
 * @returns {{campos: object, renglones: object, total: number}} El mensaje de cada campo, los de cada renglón por su id, y cuántos hay.
 */
export const erroresDeEdicion = ({ pais, fecha, montoOriginal, tipoCambio, total, renglones }, hoy = new Date()) => {
  const enPesos = pais === 'MX';
  const campos = {
    fecha: problemaDeFechas([{ etiqueta: 'fecha del gasto', fecha }], hoy)?.texto ?? null,
    montoOriginal: problemaDeNumero(montoOriginal),
    tipoCambio: enPesos ? problemaDeNumero(tipoCambio) ?? (valorNumerico(tipoCambio) > 0 ? null : 'Escribe el tipo de cambio.') : null,
    total: problemaDeNumero(total),
  };
  const porRenglon = Object.fromEntries(renglones.map((r) => [r.id, { precio: problemaDeNumero(r.price), cantidad: problemaDeNumero(r.quantity) }]));
  const cuantos = [campos, ...Object.values(porRenglon)].flatMap(Object.values).filter(Boolean).length;
  return { campos, renglones: porRenglon, total: cuantos };
};
