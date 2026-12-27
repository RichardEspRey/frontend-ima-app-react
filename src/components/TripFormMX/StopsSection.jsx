import React from 'react';
import { Paper, Typography, Grid, TextField, IconButton } from '@/components/ui/piezas';
import { Delete as DeleteIcon } from '../ui/iconos';
import { ListaDocumentos } from '../documentos/ListaDocumentos';
import { ListaViva } from '@/components/ui/listaViva';
import { useLlaves } from '@/hooks/useLlaves';

const StopsSection = ({ stops, stageIndex, updateStop, removeStop, openDocModal }) => {
    const llaves = useLlaves(stops?.length ?? 0);
    const quitar = (si) => {
        llaves.quitar(si);
        removeStop(stageIndex, si);
    };

    return (
        <ListaViva>
            {stops?.length > 0 && (
                <Grid key="paradas" size={{ xs: 12 }}>
                    <Paper sx={{ p: 2, bgcolor: 'var(--c-fff8e1)', border: '1px dashed var(--c-ffb74d)' }}>
                        <Typography variant="subtitle2" color="warning.dark">Paradas</Typography>
                        <ListaViva>
                            {stops.map((stop, si) => (
                                <Grid container spacing={1} key={llaves.llave(si)} alignItems="center" sx={{ mt: 1 }}>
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
                                        <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => quitar(si)}>
                                            <DeleteIcon />
                                        </IconButton>
                                    </Grid>
                                </Grid>
                            ))}
                        </ListaViva>
                    </Paper>
                </Grid>
            )}
        </ListaViva>
    );
};

export default StopsSection;