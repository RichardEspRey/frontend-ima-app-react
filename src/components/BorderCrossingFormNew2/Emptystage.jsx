import React from 'react';
import { Grid, TextField, Paper, Typography, Stack, Autocomplete } from '@/components/ui/piezas';
import { Place as PlaceIcon, Flag as FlagIcon } from '../ui/iconos';
import { format } from 'date-fns';
import { CampoNumero } from '@/components/ui/campoNumero';
import { marcaDeError } from '../../utils/primerError';

const EmptyStage = ({ etapa, index, updateStage, origenes, errores }) => {
    return (
        <Grid container spacing={3}>
            {/* ORIGEN (MOVIMIENTO VACÍO) */}
            <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2, height: '100%', bgcolor: 'var(--surface-2)' }}>
                    <Typography variant="subtitle2" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <PlaceIcon fontSize="small" /> ORIGEN (MOVIMIENTO VACÍO)
                    </Typography>
                    
                    <Stack spacing={2}>
                        <Autocomplete
                            freeSolo
                            options={origenes || []}
                            getOptionLabel={(option) => typeof option === 'string' ? option : option.nombre}
                            value={etapa.origin || ''}
                            onChange={(event, newValue) => {
                                if (newValue && typeof newValue === 'object') {
                                    updateStage(index, 'origin', newValue.nombre);
                                    updateStage(index, 'zip_code_origin', newValue.zip_code);
                                } else {
                                    updateStage(index, 'origin', newValue || '');
                                }
                            }}
                            renderInput={(params) => (
                                <TextField {...params} label="Ciudad origen" size="small" fullWidth onChange={(e) => updateStage(index, 'origin', e.target.value)} {...marcaDeError(errores?.origin)} />
                            )}
                        />

                        <Stack direction="row" spacing={1}>
                            <TextField label="Zip Code" size="small" sx={{ width: 110 }} value={etapa.zip_code_origin || ''} onChange={e => updateStage(index, 'zip_code_origin', e.target.value)} />
                            <TextField 
                                label="Fecha de salida" type="date" InputLabelProps={{ shrink: true }} size="small" fullWidth 
                                value={etapa.date_of_departure ? format(new Date(etapa.date_of_departure), 'yyyy-MM-dd') : ''} 
                                onChange={e => updateStage(index, 'date_of_departure', e.target.value ? new Date(e.target.value + 'T12:00:00') : null)} 
                            />
                        </Stack>
                    </Stack>
                </Paper>
            </Grid>

            {/* DESTINO (MOVIMIENTO VACÍO) */}
            <Grid size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 2, height: '100%', bgcolor: 'var(--surface-2)' }}>
                    <Typography variant="subtitle2" color="error" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <FlagIcon fontSize="small" /> DESTINO (MOVIMIENTO VACÍO)
                    </Typography>
                    <Stack spacing={2}>
                        <TextField label="Ciudad destino" fullWidth size="small" value={etapa.destination || ''} onChange={e => updateStage(index, 'destination', e.target.value)} {...marcaDeError(errores?.destination)} />
                        <Stack direction="row" spacing={1}>
                            <TextField label="Zip Destino" size="small" sx={{ width: 110 }} value={etapa.zip_code_destination || ''} onChange={e => updateStage(index, 'zip_code_destination', e.target.value)} />
                            <TextField 
                                label="Fecha de llegada" type="date" InputLabelProps={{ shrink: true }} size="small" fullWidth 
                                value={etapa.delivery_date ? format(new Date(etapa.delivery_date), 'yyyy-MM-dd') : ''} 
                                onChange={e => updateStage(index, 'delivery_date', e.target.value ? new Date(e.target.value + 'T12:00:00') : null)} 
                            />
                        </Stack>
                    </Stack>
                </Paper>
            </Grid>

            {/* METRICS */}
            <Grid size={{ xs: 12 }}>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <CampoNumero label="Millas PC*Miler" value={etapa.millas_pcmiller || ''} onChange={(valor) => updateStage(index, 'millas_pcmiller', valor)} error={errores?.millas_pcmiller} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <CampoNumero label="Millas prácticas" value={etapa.millas_pcmiller_practicas || ''} onChange={(valor) => updateStage(index, 'millas_pcmiller_practicas', valor)} error={errores?.millas_pcmiller_practicas} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField fullWidth size="small" label="Comentarios" value={etapa.comments || ''} onChange={e => updateStage(index, 'comments', e.target.value)} />
                    </Grid>
                </Grid>
            </Grid>
        </Grid>
    );
};

export default EmptyStage;