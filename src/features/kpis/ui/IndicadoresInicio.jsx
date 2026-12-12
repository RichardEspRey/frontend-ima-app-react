import { useState } from 'react';
import { Box, CircularProgress, Paper, Typography } from '@mui/material';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import { useMisKpis } from '../../../entities/kpi';
import { COLOR, describirError } from '../../../shared/ui';
import { TarjetaKpi } from './TarjetaKpi';
import { DialogoMetaKpi } from './DialogoMetaKpi';

const VACIO_SX = {
  p: { xs: 2.5, lg: 3 }, borderRadius: 2, border: `1px dashed ${COLOR.BORDE}`, bgcolor: COLOR.CABECERA,
  display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', py: 6,
};

const Vacio = ({ titulo, texto }) => (
  <Paper elevation={0} sx={VACIO_SX}>
    <Box
      sx={{
        width: 52, height: 52, borderRadius: 2, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        bgcolor: COLOR.RELLENO, color: COLOR.TENUE, mb: 1.5,
      }}
    >
      <InsightsOutlinedIcon />
    </Box>
    <Typography fontWeight={800} color={COLOR.TINTA}>{titulo}</Typography>
    <Typography sx={{ color: COLOR.TEXTO_SUAVE, lineHeight: 1.65, fontSize: '0.875rem', mt: 0.5 }}>{texto}</Typography>
  </Paper>
);

/**
 * Los KPIs asignados a quien tiene la sesión, para la columna derecha de Inicio.
 *
 * @param {object} props Propiedades.
 * @param {boolean} [props.puedeEditar] Si tiene `kpis_metas`: muestra el lápiz de cada tarjeta.
 * @returns {object} Las tarjetas, o el estado de carga, error o sin KPIs.
 */
export function IndicadoresInicio({ puedeEditar = false }) {
  const { data: kpis, isPending, error } = useMisKpis();
  const [editando, setEditando] = useState(null);

  if (isPending) {
    return (
      <Paper elevation={0} sx={{ ...VACIO_SX, borderStyle: 'solid', bgcolor: COLOR.BLANCO }}>
        <CircularProgress size={24} />
      </Paper>
    );
  }
  if (error && !kpis?.length) return <Vacio titulo="No se pudieron cargar" texto={describirError(error).mensaje} />;
  if (!kpis?.length) {
    return <Vacio titulo="Sin indicadores asignados" texto="Cuando te asignen KPIs en el Gestor de KPIs aparecerán aquí, mes por mes." />;
  }

  return (
    <>
      {kpis.map((kpi) => (
        <TarjetaKpi key={kpi.clave} kpi={kpi} onEditar={puedeEditar ? setEditando : undefined} />
      ))}
      <DialogoMetaKpi kpi={editando} onClose={() => setEditando(null)} />
    </>
  );
}
