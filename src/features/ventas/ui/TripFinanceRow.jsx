import React from 'react';
import {
  TableRow,
  TableCell,
  IconButton,
  Chip,
  Stack,
  Typography,
  Collapse,
  Box,
  Divider,
  Table,
  TableHead,
  TableBody,
  Tooltip,
  Badge,
} from '../../../shared/ui/piezas';
import {
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
} from '../../../shared/ui/iconos';
import { STATUS_OPTIONS, money, countCriticalStages, fechaCorta, finalizacionDeViaje } from '../../../entities/finance';
import { StageDetailRow } from './StageDetailRow'; 

import { useAuthStore } from '../../../entities/session';
import { COLOR } from '../../../shared/ui/tokens';

const StatusChip = ({ value }) => {
  const meta = STATUS_OPTIONS.find(o => o.value === Number(value));
  if (!meta) return <Chip size="small" label="Desconocido" />;
  return (
    <Chip
      label={meta.label}
      size="small"
      sx={{ bgcolor: meta.color, color: ['var(--c-fdd835)'].includes(meta.color) ? 'var(--fg)' : COLOR.SOBRE_COLOR, fontWeight: 600 }}
    />
  );
};

const AlertBadge = ({ count, statusValue, tooltip }) => {
    if (count <= 0) return null;
    const meta = STATUS_OPTIONS.find(o => o.value === statusValue);
    return (
        <Tooltip title={tooltip}>
            <Badge
                badgeContent={count}
                sx={{ '& .ImaBadge-badge': { bgcolor: meta.color, color: statusValue === 2 ? 'black' : 'white' } }}
            >
                <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: meta.color }} />
            </Badge>
        </Tooltip>
    );
};

/**
 * Un viaje en ventas, con sus etapas desplegables.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.trip El viaje.
 * @param {boolean} props.isOpen Si se muestra.
 * @param {Function} props.onToggle Despliega o recoge el viaje.
 * @param {Function} props.onStageChange Cambia un campo de una etapa.
 * @returns {object} El componente renderizado.
 */
export const TripFinanceRow = ({ trip, isOpen, onToggle, onStageChange }) => {
  
  const { user } = useAuthStore(); 
  
  const criticalCounts = countCriticalStages(trip.stages);
  const finalizacion = finalizacionDeViaje(trip);

  const ROLES_PERMITIDOS = ['admin', 'dev'];
  const userRole = (user?.tipo_usuario || '').toLowerCase();
  // eslint-disable-next-line no-unused-vars
  const canViewDeficit = ROLES_PERMITIDOS.includes(userRole);

  return (
    <>
      <TableRow hover>
        <TableCell width={48}>
          <IconButton size="small" onClick={() => onToggle(trip.trip_id)}>
            {isOpen ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          </IconButton>
        </TableCell>
        <TableCell sx={{ fontWeight: 500 }}>{trip.trip_number}</TableCell>
        <TableCell>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip size="small" label={trip.etapas_totales ? `${trip.stages_count} de ${trip.etapas_totales}` : `${trip.stages_count}`} sx={{ fontWeight: 600 }} />
            <Typography variant="body2" color="text.secondary">etapas</Typography>
          </Stack>
        </TableCell>
        <TableCell align="right">{money(trip.total_tarifa)}</TableCell>
        <TableCell align="right">{money(trip.total_pagada ?? 0)}</TableCell>
        <TableCell sx={{ whiteSpace: 'nowrap', color: finalizacion ? 'inherit' : 'text.disabled' }}>{fechaCorta(finalizacion) || '—'}</TableCell>
        <TableCell><StatusChip value={trip.status_trip} /></TableCell>
        <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
          <Stack direction="row" spacing={1} justifyContent="center">
             <AlertBadge count={criticalCounts[0]} statusValue={0} tooltip={`${criticalCounts[0]} pendiente(s) de cobrar`} />
             <AlertBadge count={criticalCounts[1]} statusValue={1} tooltip={`${criticalCounts[1]} pendiente(s) de pago`} />
             <AlertBadge count={criticalCounts[2]} statusValue={2} tooltip={`${criticalCounts[2]} RTS`} />
          </Stack>
        </TableCell>
      </TableRow>

      <TableRow>
        <TableCell colSpan={8} sx={{ p: 0, borderBottom: isOpen ? '1px solid rgba(224,224,224,1)' : 0 }}>
          <Collapse in={isOpen} timeout="auto" unmountOnExit>
            <Box sx={{ p: 2 }}>
              <Typography variant="h6" fontWeight={600} gutterBottom>Etapas</Typography>
              <Divider sx={{ mb: 1 }} />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Invoice Number</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Company</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Origen</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Destino</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Tarifa (rate)</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Método de pago</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Tarifa pagada</TableCell>
                    <TableCell sx={{ fontWeight: 600, textAlign: 'center' }}>Días crédito</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: COLOR.PELIGRO }}>% Déficit</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Estatus</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {trip.stages.map(s => (
                    <StageDetailRow 
                      key={s.trip_stage_id}
                      trip_id={trip.trip_id}
                      stage={s} 
                      handleStageFieldChange={onStageChange}
                    />
                  ))}
                </TableBody>
              </Table>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
};