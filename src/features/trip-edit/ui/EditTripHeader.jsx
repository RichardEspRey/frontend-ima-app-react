import { Box, Typography, Stack, Button, Paper } from '../../../shared/ui/piezas';
import { ArrowBack as ArrowBackIcon } from '../../../shared/ui/iconos';

/**
 * Encabezado de la edición de un viaje.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.formData Datos del viaje.
 * @param {string} props.tripId El viaje.
 * @param {Function} props.handleSaveChanges Guarda los cambios.
 * @param {Function} props.navigate Navega a otra pantalla.
 * @param {boolean} [props.guardando] Si se está guardando.
 * @returns {object} El componente renderizado.
 */
const EditTripHeader = ({ formData, tripId, handleSaveChanges, navigate, guardando = false }) => {
    return (
        <Paper sx={{ p: 2, mb: 3, position: 'sticky', top: 10, zIndex: 100, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: 3 }}>
            <Box>
                <Typography variant="h5" component="h1" fontWeight={650}>Editar viaje #{formData.trip_number || tripId}</Typography>
                
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                    <Typography variant="body1" fontWeight={600} color="primary.main">
                        {formData.driver_nombre || 'Sin conductor asignado'}
                    </Typography>
                    
                    {formData.truck_unidad && (
                        <>
                            <Typography variant="body2" color="text.disabled">•</Typography>
                            <Typography variant="body1" fontWeight={500} color="text.secondary">
                                Unidad {formData.truck_unidad}
                            </Typography>
                        </>
                    )}

                    {(formData.caja_no_caja || formData.caja_externa_no_caja) && (
                        <>
                            <Typography variant="body2" color="text.disabled">•</Typography>
                            <Typography variant="body1" fontWeight={500} color="text.secondary">
                                Caja {formData.caja_no_caja || formData.caja_externa_no_caja}
                            </Typography>
                        </>
                    )}
                </Stack>

                <Typography variant="caption" color="textSecondary">Estado: {formData.status}</Typography>
            </Box>
            <Stack direction="row" spacing={2}>
                <Button 
                    variant="outlined"
                    color="inherit"
                    startIcon={<ArrowBackIcon />} 
                    onClick={() => navigate(-1)}
                >
                    Cancelar
                </Button>
                <Button variant="contained" onClick={handleSaveChanges} disabled={guardando || formData.status === 'Completed'}>
                    {guardando ? 'Guardando…' : 'Guardar'}
                </Button>
            </Stack>
        </Paper>
    );
};

export default EditTripHeader;