import { TableCell, TableRow, Stack, Tooltip, Chip } from '@/components/ui/piezas';
import { CheckCircle as CheckCircleIcon, Cancel as CancelIcon } from './ui/iconos';
import { valorMostrado } from '../utils/margenColumnas';

const money = (v) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, currencyDisplay: 'symbol' })
    .format(Number(v || 0));

const millas = (v) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(v);

export const MargenRow = ({ trip, enMillas = false }) => {

    const currentMargin = trip.totalMargin;
    const isMarginPositive = currentMargin >= 0;

    const isDieselOk = trip.isDieselOk;
    const isDriverPaid = trip.isDriverPaid;

    const isCompleted = trip.isCompleted;

    const monto = (campo) => {
        const v = valorMostrado(trip, campo, enMillas);
        return v === null ? '—' : money(v);
    };

    return (
        <TableRow hover>

            <TableCell sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{trip.trip_number}</TableCell>

            <TableCell>{trip.brokerGoingUp || '—'}</TableCell>

            <TableCell>
                {trip.estadoGoingUp ? (
                    <Tooltip title={trip.destinoGoingUp}>
                        <span>{trip.estadoGoingUp}</span>
                    </Tooltip>
                ) : (trip.destinoGoingUp || '—')}
            </TableCell>

            <TableCell align="right" sx={{ fontVariantNumeric: 'lining-nums' }}>
                {trip.millasPracticas > 0 ? millas(trip.millasPracticas) : '—'}
            </TableCell>

            <TableCell align="right">
                <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={1}>
                    <Tooltip title="Total Rate de Ventas">
                        <CheckCircleIcon color="success" fontSize="small" />
                    </Tooltip>
                    <span>{monto('total_rate')}</span>
                </Stack>
            </TableCell>

            <TableCell align="right">
                <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={1}>
                    <Tooltip title={isDieselOk ? "Información completa" : "Falta Estado o Fleet One"}>
                        {isDieselOk ? (
                            <CheckCircleIcon color="success" fontSize="small" />
                        ) : (
                            <CancelIcon color="error" fontSize="small" />
                        )}
                    </Tooltip>
                    <span>{monto('diesel')}</span>
                </Stack>
            </TableCell>

            <TableCell align="right">
                <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={1}>
                    <Tooltip title={isDriverPaid ? "Chofer pagado" : "Pago pendiente / autorizado"}>
                        {isDriverPaid ? (
                            <CheckCircleIcon color="success" fontSize="small" />
                        ) : (
                            <CancelIcon color="error" fontSize="small" />
                        )}
                    </Tooltip>
                    <span>{monto('driver_pay')}</span>
                </Stack>
            </TableCell>

            <TableCell align="center">
                <Chip
                    label={isCompleted ? "Completado" : "Pendiente"}
                    color={isCompleted ? "success" : "warning"}
                    size="small"
                    variant={isCompleted ? "filled" : "outlined"}
                    sx={{ fontWeight: 600, minWidth: 90 }}
                />
            </TableCell>

            <TableCell
                align="right"
                sx={{ fontWeight: 600, color: isMarginPositive ? 'var(--c-2e7d32)' : 'var(--c-d32f2f)', bgcolor: 'var(--surface-3)' }}
            >
                {monto('totalMargin')}
            </TableCell>
        </TableRow>
    );
};
