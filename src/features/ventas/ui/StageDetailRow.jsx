import React from 'react';
import {
  TableCell,
  TableRow,
  TextField,
  Select,
  MenuItem,
  InputAdornment,
  Box,
  Typography,
  Chip,
} from '../../../shared/ui/piezas';
import { PAYMENT_METHODS, STATUS_OPTIONS } from '../../../entities/finance';
import { useAuthStore } from '../../../entities/session';
import { AccessTime as AccessTimeIcon } from '../../../shared/ui/iconos';
import { COLOR } from '../../../shared/ui/tokens';
import { leerFecha } from '../../../shared/lib/fechas';

const money = (v) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, currencyDisplay: 'symbol' })
    .format(Number(v || 0));

const renderStatusValue = (val) => {
    const opt = STATUS_OPTIONS.find(o => o.value === Number(val));
    if (!opt) return <Typography variant="body2" color="text.secondary">Seleccionar status…</Typography>;
    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: opt.color }} />
            <Typography variant="body2" fontWeight={500}>{opt.label}</Typography>
        </Box>
    );
};

/**
 * Una etapa en ventas, con los campos para registrar su cobro.
 *
 * @param {object} props Propiedades del componente.
 * @param {number} props.trip_id El viaje.
 * @param {object} props.stage La etapa.
 * @param {Function} props.handleStageFieldChange Cambia un campo de la etapa.
 * @returns {object} El componente renderizado.
 */
export const StageDetailRow = ({ trip_id, stage, handleStageFieldChange }) => {
    const { user } = useAuthStore();

    const ROLES_PERMITIDOS = ['admin', 'dev'];
    const userRole = (user?.tipo_usuario || '').toLowerCase();
    // eslint-disable-next-line no-unused-vars
    const canViewDeficit = ROLES_PERMITIDOS.includes(userRole);

    const statusVal = Number(stage.status);
    const isPagada = statusVal === 3; 
    
    let daysCounter = '-';
    let daysColor = 'default';

    if (statusVal !== 0 && stage.fecha_inicio_cobro) {
        const start = leerFecha(String(stage.fecha_inicio_cobro).replace(' ', 'T'));
        
        let end;
        if (isPagada && stage.fecha_pago_final) {
            end = leerFecha(String(stage.fecha_pago_final).replace(' ', 'T'));
        } else {
            end = new Date(); 
        }

        const diffTime = Math.abs(end - start);
        const diffDays = start && end ? Math.ceil(diffTime / (1000 * 60 * 60 * 24)) : null;
        
        daysCounter = diffDays === null ? '-' : `${diffDays} días`;

        if (isPagada) {
            daysColor = 'success';
        } else {
            if (diffDays > 45) daysColor = 'error'; 
            else if (diffDays > 30) daysColor = 'warning'; 
            else daysColor = 'primary'; 
        }
    }

    let deficitContent = '-';
    let deficitColor = 'text.secondary';

    if (isPagada) {
        const rate = Number(stage.rate_tarifa || 0);
        const paidStr = String(stage.paid_rate || '').replace(/[^\d.-]/g, '');
        const paid = Number(paidStr || 0);

        if (rate > 0) {
            const difference = rate - paid;
            const percent = (difference / rate) * 100;
            
            deficitContent = `${percent.toFixed(2)}%`;
            
            if (percent > 0) deficitColor = 'error.main';
            else if (percent < 0) deficitColor = 'success.main';
            else deficitColor = 'text.primary';
        }
    }

    return (
        <TableRow hover selected={!!stage._dirty} sx={stage._dirty ? { bgcolor: COLOR.AVISO_FONDO } : undefined}>
            <TableCell>
                <div className="font-medium text-fg">{stage.company_name || '-'}</div>
                <div className="text-fg-subtle">{stage.invoice_number || 'Sin invoice'}</div>
            </TableCell>
            <TableCell sx={{ minWidth: 140 }}>
                <div>{stage.origin || '-'}</div>
                <div className="text-fg-subtle">{stage.destination || '-'}</div>
            </TableCell>
            
            <TableCell sx={{ fontWeight: 600, color: 'var(--marca-texto)' }}>
                {stage.rate_tarifa != null ? money(stage.rate_tarifa) : <em>-</em>}
            </TableCell>

            <TableCell sx={{ width: 125 }}>
                <Select
                    size="small"
                    value={stage.payment_method}
                    onChange={(e) => handleStageFieldChange(trip_id, stage.trip_stage_id, 'payment_method', e.target.value)}
                    displayEmpty
                    fullWidth
                    sx={{ bgcolor: stage._dirty ? 'var(--c-ffe0b2)' : 'transparent' }} 
                >
                    <MenuItem value=""><em>Seleccionar…</em></MenuItem>
                    {PAYMENT_METHODS.map(opt => (
                        <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                    ))}
                </Select>
            </TableCell>

            <TableCell sx={{ width: 110, minWidth: 100 }}>
                <TextField
                    size="small"
                    value={stage.paid_rate}
                    onChange={(e) => {
                        const clean = e.target.value === '' ? '' : e.target.value.replace(/[^\d.]/g, '');
                        handleStageFieldChange(trip_id, stage.trip_stage_id, 'paid_rate', clean);
                    }}
                    placeholder="0.00"
                    inputProps={{ inputMode: 'decimal' }}
                    fullWidth
                    sx={{ bgcolor: stage._dirty ? 'var(--c-ffe0b2)' : 'transparent' }}
                    InputProps={{
                        startAdornment: <InputAdornment position="start">$</InputAdornment>,
                    }}
                />
            </TableCell>

            <TableCell align="center">
                {daysCounter !== '-' ? (
                    <Chip 
                        icon={!isPagada ? <AccessTimeIcon fontSize="small"/> : null}
                        label={daysCounter} 
                        size="small" 
                        color={daysColor} 
                        variant={isPagada ? "filled" : "outlined"}
                        sx={{ fontWeight: 650 }}
                    />
                ) : (
                    <Typography variant="caption" color="text.secondary">—</Typography>
                )}
            </TableCell>

            
            <TableCell sx={{ fontWeight: 600 }}>
                <Typography variant="body2" color={deficitColor} fontWeight={650}>
                    {isPagada ? deficitContent : '-'}
                </Typography>
            </TableCell>
            

            <TableCell sx={{ width: 200, minWidth: 190 }}>
                <Select
                    size="small"
                    value={stage.status}
                    onChange={(e) => handleStageFieldChange(trip_id, stage.trip_stage_id, 'status', Number(e.target.value))}
                    displayEmpty
                    fullWidth
                    sx={{ bgcolor: stage._dirty ? 'var(--c-ffe0b2)' : 'transparent' }}
                    renderValue={renderStatusValue}
                >
                    <MenuItem value=""><em>Seleccionar status…</em></MenuItem>
                    {STATUS_OPTIONS.map(opt => (
                        <MenuItem key={opt.value} value={opt.value}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: opt.color }} />
                                {opt.label}
                            </Box>
                        </MenuItem>
                    ))}
                </Select>
            </TableCell>
        </TableRow>
    );
};