import { fechaISOLocal } from '../utils/fechas';
import { posicionesDe } from '../utils/llantas';

const aleatorio = (semilla) => {
  let a = semilla;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const haceDias = (dias) => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - dias);
  return fechaISOLocal(fecha);
};

const generar = (tipo, nombres, semilla) => {
  const azar = aleatorio(semilla);
  return nombres.map((unidad, i) => ({
    id: `${tipo}-${i + 1}`,
    unidad,
    tipo,
    llantas: Object.fromEntries(posicionesDe(tipo).map((posicion) => {
      const dias = 8 + Math.floor(azar() * 290);
      return [posicion, { fecha: haceDias(dias), millas: Math.round((dias * (220 + azar() * 180)) / 10) * 10 }];
    })),
  }));
};

export const unidadesDeEjemplo = () => [
  ...generar('camion', ['101', '102', '103', '105', '108', '110', '112', '115', '118', '120'], 20261215),
  ...generar('caja', ['C-201', 'C-202', 'C-204', 'C-207', 'C-209', 'C-211', 'C-214', 'C-216'], 1215),
];
