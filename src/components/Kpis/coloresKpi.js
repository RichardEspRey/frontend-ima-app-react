import { ESTADO_MES } from '../../utils/kpis';

export const COLORES_ESTADO = {
  [ESTADO_MES.CUMPLE]: { barra: '#22c55e', texto: 'var(--green-700)', forma: 'listo', etiqueta: 'Meta cumplida' },
  [ESTADO_MES.FALLA]: { barra: '#ef4444', texto: 'var(--red-700)', forma: 'error', etiqueta: 'Meta no cumplida' },
  [ESTADO_MES.EN_CURSO]: { barra: '#93c5fd', texto: 'var(--blue-700)', forma: 'mitad', tono: 'azul', etiqueta: 'Mes en curso' },
  [ESTADO_MES.SIN_META]: { barra: 'var(--line-strong)', texto: 'var(--fg-subtle)', forma: 'espera', etiqueta: 'Sin meta' },
};
