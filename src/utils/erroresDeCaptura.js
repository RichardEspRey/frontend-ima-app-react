import { problemaDeFechas } from './fechas';
import { problemaDeNumero, valorNumerico } from './numeros';
import { TIPO_GASTO_MANTENIMIENTO } from '../services/mantenimiento';

const faltaSubcategoria = (renglon) => String(renglon.expenseType) === TIPO_GASTO_MANTENIMIENTO && renglon.category && !renglon.subcategory;

const deRenglon = (renglon) => ({
  subcategoria: faltaSubcategoria(renglon) ? 'Elige la subcategoría.' : null,
  precio: problemaDeNumero(renglon.price),
  cantidad: problemaDeNumero(renglon.quantity),
});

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
