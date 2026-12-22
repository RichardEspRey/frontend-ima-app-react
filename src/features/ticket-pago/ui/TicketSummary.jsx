import { Paper, Stack, Typography, Divider } from "../../../shared/ui/piezas";
import { COLOR } from "../../../shared/ui/tokens";

/**
 * Resumen del total a pagar.
 *
 * @param {object} props Propiedades del componente.
 * @param {number} props.totalMillasAjustadas Millas después de los ajustes.
 * @param {number} props.customRate Tarifa por milla.
 * @param {(Array|number)} props.gastos Los gastos.
 * @param {number} props.totalAvances Suma de anticipos.
 * @param {number} props.totalPagar Total a pagar.
 * @returns {object} El componente renderizado.
 */
const TicketSummary = ({ totalMillasAjustadas, customRate, gastos, totalAvances, totalPagar }) => {
  return (
    <Paper elevation={0} sx={{ bgcolor: 'var(--accion-hover)', color: COLOR.SOBRE_COLOR, p: 3, borderRadius: 2, textAlign: 'right' }}>
        <Stack spacing={1}>
            <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="rgba(255,255,255,0.7)">Millas totales (ajustadas):</Typography>
                <Typography variant="body1" fontWeight={600}>{totalMillasAjustadas.toFixed(2)} mi</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="rgba(255,255,255,0.7)">Subtotal ({Number(customRate).toFixed(2)}/mi):</Typography>
                  <Typography variant="body1">${(Number(customRate) * totalMillasAjustadas).toFixed(2)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="rgba(255,255,255,0.7)">Otros gastos:</Typography>
                  <Typography variant="body1">${Number(gastos).toFixed(2)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="rgba(255,255,255,0.7)">Total anticipos:</Typography>
                  <Typography variant="body1" color="error.light">-${totalAvances.toFixed(2)}</Typography>
            </Stack>
            
            <Divider sx={{ borderColor: 'rgba(255,255,255,0.2)', my: 1 }} />
            
            <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h6" fontWeight={400}>Total a pagar:</Typography>
                <Typography variant="h3" fontWeight={600}>${isNaN(totalPagar) ? "0.00" : totalPagar.toFixed(2)}</Typography>
            </Stack>
        </Stack>
    </Paper>
  );
};

export default TicketSummary;