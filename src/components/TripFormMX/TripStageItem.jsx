import React from 'react';
import { Box, Typography, Paper, Stack, IconButton, Chip, Button } from '@/components/ui/piezas';
import { Delete as DeleteIcon, AddCircleOutline as AddCircleOutlineIcon } from '../ui/iconos';

import EmptyStage from './EmptyStage';
import NormalStage from './NormalStage';

const TripStageItem = (props) => {
    const { etapa, index, removeStage, addStop } = props;
    const isEmpty = etapa.stageType === 'emptyMileage';

    return (
        <Paper elevation={0} sx={{ overflow: 'hidden', border: '1px solid var(--line)' }}>
            
            <Box sx={{ bgcolor: isEmpty ? 'var(--surface-4)' : 'var(--c-e3f2fd)', px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Stack direction="row" spacing={1} alignItems="center">
                    <Chip label={`#${index + 1}`} size="small" sx={{ bgcolor: isEmpty ? 'var(--fg-subtle)' : 'var(--accion)', color: 'white', fontWeight: 650 }} />
                    <Typography variant="subtitle1" fontWeight={600}>{isEmpty ? 'Etapa vacía' : 'Viaje normal'}</Typography>
                </Stack>
                <Box>
                    {!isEmpty && <Button size="small" startIcon={<AddCircleOutlineIcon />} onClick={() => addStop(index)} sx={{ mr: 1 }}>Parada</Button>}
                    <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => removeStage(index)}>
                        <DeleteIcon />
                    </IconButton>
                </Box>
            </Box>

            <Box sx={{ p: 3 }}>
                {isEmpty ? (
                    <EmptyStage {...props} />
                ) : (
                    <NormalStage {...props} />
                )}
            </Box>
        </Paper>
    );
};

export default TripStageItem;