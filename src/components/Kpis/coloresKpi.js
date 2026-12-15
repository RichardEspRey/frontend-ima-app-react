import { ESTADO_MES } from '../../utils/kpis';

export const COLORES_ESTADO = {
  [ESTADO_MES.CUMPLE]: { barra: '#22c55e', texto: '#15803d', fondo: '#f0fdf4', etiqueta: 'Meta cumplida' },
  [ESTADO_MES.FALLA]: { barra: '#ef4444', texto: '#b91c1c', fondo: '#fef2f2', etiqueta: 'Meta no cumplida' },
  [ESTADO_MES.EN_CURSO]: { barra: '#93c5fd', texto: '#1d4ed8', fondo: '#eff6ff', etiqueta: 'Mes en curso' },
  [ESTADO_MES.SIN_META]: { barra: '#cbd5e1', texto: '#64748b', fondo: '#f1f5f9', etiqueta: 'Sin meta' },
};
