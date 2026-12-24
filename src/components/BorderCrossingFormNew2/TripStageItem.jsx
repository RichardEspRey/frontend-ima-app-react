import React from 'react';
import { Box, Collapse, Typography, Paper, Stack, IconButton, Chip, Button } from '@/components/ui/piezas';
import { BotonPlegar, RutaDeEtapa } from '@/components/ui/botonPlegar';
import { usePlegable } from '@/hooks/usePlegable';
import { Delete as DeleteIcon, AddCircleOutline as AddCircleOutlineIcon } from '../ui/iconos';

import EmptyStage from './EmptyStage';
import BorderCrossingStage from './BorderCrossingStage';

const TripStageItem = (props) => {
    const { etapa, index, removeStage, addStop } = props;
    const isEmpty = etapa.stageType === 'emptyMileage';
    const { abierta, alternar, abrir } = usePlegable(props.errores);

    return (
        <Paper elevation={0} sx={{ overflow: 'hidden', border: '1px solid var(--line)' }}>
            
            <Box sx={{ bgcolor: isEmpty ? 'var(--surface-4)' : 'var(--c-fff3e0)', px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                    <BotonPlegar abierta={abierta} onClick={alternar} que={`la etapa ${index + 1}`} />
                    <Chip label={`#${index + 1}`} size="small" sx={{ bgcolor: isEmpty ? 'var(--fg-subtle)' : '#ff9800', color: 'white', fontWeight: 650 }} />
                    <Typography variant="subtitle1" fontWeight={600}>{isEmpty ? 'Etapa vacía' : 'Cruce fronterizo'}</Typography>
                    {!abierta && <RutaDeEtapa etapa={etapa} />}
                </Stack>
                <Box sx={{ flexShrink: 0 }}>
                    {!isEmpty && <Button size="small" startIcon={<AddCircleOutlineIcon />} onClick={() => { abrir(); addStop(index); }} sx={{ mr: 1 }}>Parada</Button>}
                    <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => removeStage(index)}>
                        <DeleteIcon />
                    </IconButton>
                </Box>
            </Box>

            <Collapse in={abierta}>
            <Box sx={{ p: 3 }}>
                {isEmpty ? (
                    <EmptyStage {...props} />
                ) : (
                    <BorderCrossingStage {...props} />
                )}
            </Box>
            </Collapse>
        </Paper>
    );
};

export default TripStageItem;