import React from 'react';
import { Paper, Typography, Grid, TextField, IconButton } from '@/components/ui/piezas';
import { Delete as DeleteIcon } from '../ui/iconos';
import { ListaDocumentos } from '../documentos/ListaDocumentos';

const StopsSection = ({ stops, stageIndex, updateStop, removeStop, openDocModal }) => {
    if (!stops || stops.length === 0) return null;

    return (
        <Grid size={{ xs: 12 }}>
            <Paper sx={{ p: 2, bgcolor: 'var(--c-fff8e1)', border: '1px dashed var(--c-ffb74d)' }}>
                <Typography variant="subtitle2" color="warning.dark">Paradas</Typography>
                {stops.map((stop, si) => (
                    <Grid container spacing={1} key={si} alignItems="center" sx={{ mt: 1 }}>
                        <Grid size={{ xs: 5 }}>
                            <TextField label="Ubicación" size="small" fullWidth value={stop.location} onChange={e => updateStop(stageIndex, si, 'location', e.target.value)} />
                        </Grid>
                        <Grid size={{ xs: 3 }}>
                            <TextField label="Hora" type="time" size="small" fullWidth InputLabelProps={{ shrink: true }} value={stop.time_of_delivery} onChange={e => updateStop(stageIndex, si, 'time_of_delivery', e.target.value)} />
                        </Grid>
                        <Grid size={{ xs: 3 }}>
                            <ListaDocumentos
                                documentos={[{ id: 'bl_firmado_doc', etiqueta: 'BL firmado', doc: stop.bl_firmado_doc }]}
                                onSubir={(docKey) => openDocModal(stageIndex, docKey, si)}
                            />
                        </Grid>
                        <Grid size={{ xs: 1 }}>
                            <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => removeStop(stageIndex, si)}>
                                <DeleteIcon />
                            </IconButton>
                        </Grid>
                    </Grid>
                ))}
            </Paper>
        </Grid>
    );
};

export default StopsSection;