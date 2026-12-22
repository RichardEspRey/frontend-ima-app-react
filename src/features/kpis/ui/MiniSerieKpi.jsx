import { Box } from '../../../shared/ui/piezas';
import { mesesConEstado } from '../../../entities/kpi';
import { COLORES_ESTADO_KPI } from './coloresKpi';

const ALTO = 26;

/**
 * Los 12 meses de un KPI en miniatura, con el color de cada mes frente a la meta.
 *
 * @param {object} props Propiedades.
 * @param {object} props.kpi El KPI con `serie`, `meta` y `sentido`.
 * @returns {object} La mini gráfica.
 */
export function MiniSerieKpi({ kpi }) {
  const meses = mesesConEstado(kpi);
  const tope = Math.max(...meses.map((m) => Number(m.valor) || 0), 1);
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: ALTO, width: 84, flexShrink: 0 }} aria-hidden>
      {meses.map((m) => (
        <Box
          key={m.mes}
          sx={{
            flex: 1,
            height: Math.max(((Number(m.valor) || 0) / tope) * ALTO, 2),
            borderRadius: '2px',
            bgcolor: COLORES_ESTADO_KPI[m.estado].barra,
          }}
        />
      ))}
    </Box>
  );
}
