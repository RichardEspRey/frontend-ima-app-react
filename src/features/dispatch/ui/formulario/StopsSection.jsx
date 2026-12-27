import { Paper, Typography, Grid, TextField, IconButton } from '../../../../shared/ui/piezas';
import { Delete as DeleteIcon } from '../../../../shared/ui/iconos';
import { ListaDocumentos } from '../../../../entities/trip';
import { COLOR } from '../../../../shared/ui/tokens';
import { ListaViva } from '../../../../shared/ui/ListaViva';
import { useLlaves } from '../../../../shared/ui/useLlaves';

/**
 * Las paradas en tránsito de una etapa.
 *
 * @param {object} props Propiedades del componente.
 * @param {Array} props.stops Las paradas de la etapa.
 * @param {number} props.stageIndex Posición de la etapa.
 * @param {Function} props.updateStop Cambia una parada.
 * @param {Function} props.removeStop Quita una parada.
 * @param {Function} props.openDocModal Abre la ventana para subir un documento.
 * @returns {object} El componente renderizado.
 */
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
                    <Paper sx={{ p: 2, bgcolor: COLOR.AVISO_FONDO, border: '1px dashed var(--c-ffb74d)' }}>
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