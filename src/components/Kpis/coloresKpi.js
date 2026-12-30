import { ESTADO_MES } from '../../utils/kpis';

export const COLORES_ESTADO = {
  [ESTADO_MES.CUMPLE]: { barra: '#22c55e', texto: 'var(--green-700)', fondo: 'var(--green-50)', etiqueta: 'Meta cumplida' },
  [ESTADO_MES.FALLA]: { barra: '#ef4444', texto: 'var(--red-700)', fondo: 'var(--red-50)', etiqueta: 'Meta no cumplida' },
  [ESTADO_MES.EN_CURSO]: { barra: '#93c5fd', texto: 'var(--blue-700)', fondo: 'var(--blue-50)', etiqueta: 'Mes en curso' },
  [ESTADO_MES.SIN_META]: { barra: 'var(--line-strong)', texto: 'var(--fg-subtle)', fondo: 'var(--surface-3)', etiqueta: 'Sin meta' },
};
