import React from 'react';
import { Box, Paper, Typography, Grid, TextField, Button } from '../../../shared/ui/piezas';
import { COLOR } from '../../../shared/ui/tokens';
import { Selector, SelectorBusqueda, CampoFecha, MensajeDeCampo } from '../../../shared/ui';

/**
 * Datos generales de un viaje en edición.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.formData Datos del viaje.
 * @param {Function} props.handleFormChange Cambia un dato del viaje.
 * @param {string} props.tripMode `individual` o `team`.
 * @param {Function} props.handleTripModeChange Cambia entre individual y equipo.
 * @param {string} props.trailerType `interna` o `externa`.
 * @param {Function} props.handleTrailerTypeChange Cambia el tipo de caja.
 * @param {boolean} props.isFormDisabled Si no se puede editar.
 * @param {object} props.options Listas para elegir.
 * @param {object} props.loadingStates Qué listas están cargando.
 * @param {Function} props.setIsModalCajaExternaOpen Abre o cierra el alta de caja externa.
 * @param {object} [props.errores] El mensaje de cada campo.
 * @returns {object} El componente renderizado.
 */
const GeneralTripInfo = ({
    formData,
    handleFormChange,
    tripMode,
    handleTripModeChange,
    trailerType,
    handleTrailerTypeChange,
    isFormDisabled,
    options,
    loadingStates,
    setIsModalCajaExternaOpen,
    errores
}) => {
    return (
        <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" color="primary" gutterBottom fontWeight={600}>
                Información general
            </Typography>

            <Grid container spacing={2} alignItems="flex-end"> 
                <Grid size={{ xs: 12 }}>
                    <Selector
                        valor={tripMode}
                        onChange={handleTripModeChange}
                        deshabilitado={isFormDisabled}
                        opciones={[
                            { valor: 'individual', etiqueta: 'Viaje individual' },
                            { valor: 'team', etiqueta: 'Viaje en equipo' },
                        ]}
                    />
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" display="block" color="textSecondary" mb={0.5}>
                        Trip Number
                    </Typography>
                    <TextField
                        fullWidth
                        placeholder="Ingrese número…"
                        value={formData.trip_number}
                        onChange={(e) => handleFormChange('trip_number', e.target.value)}
                        disabled={isFormDisabled}
                        variant="outlined"
                        size="small"
                        sx={{ 
                            '& .ImaInputBase-root': { backgroundColor: COLOR.BLANCO } 
                        }}
                    />
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                    <Typography variant="caption" display="block" color="textSecondary" mb={0.5}>
                        Fecha de regreso
                    </Typography>
                    <div className="custom-datepicker-wrapper">
                        <CampoFecha
                            value={formData.return_date}
                            onChange={(date) => handleFormChange('return_date', date)}
                            disabled={isFormDisabled}
                        />
                    </div>
                </Grid>

                <Grid size={{ xs: 12, md: 4 }} data-error={errores?.driver_id ? '' : undefined}>
                    <Typography variant="caption" display="block" color="textSecondary" mb={0.5}>
                        Driver principal
                    </Typography>
                    <SelectorBusqueda
                        value={formData.driver_id ? { value: formData.driver_id, label: formData.driver_nombre || `ID: ${formData.driver_id}` } : null}
                        onChange={(sel) => {
                            handleFormChange('driver_id', sel?.value || '');
                            const detail = options.drivers.find(d => d.driver_id === sel?.value);
                            handleFormChange('driver_nombre', detail?.nombre || '');
                        }}
                        recientes="operadores" options={options.drivers}
                        isLoading={loadingStates.drivers}
                        isDisabled={isFormDisabled}
                        placeholder="Seleccionar…"
                        isClearable
                        error={Boolean(errores?.driver_id)}
                    />
                    <MensajeDeCampo error={errores?.driver_id} />
                </Grid>

                {tripMode === 'team' && (
                    <Grid size={{ xs: 12, md: 4 }}>
                        <Typography variant="caption" display="block" color="textSecondary" mb={0.5}>
                            Segundo Driver
                        </Typography>
                        <SelectorBusqueda
                            value={formData.driver_id_second ? { value: formData.driver_id_second, label: formData.driver_second_nombre || `ID: ${formData.driver_id_second}` } : null}
                            onChange={(sel) => {
                                handleFormChange('driver_id_second', sel?.value || '');
                                handleFormChange('driver_second_nombre', sel?.label || '');
                            }}
                            recientes="operadores" options={options.drivers.filter(d => d.value !== formData.driver_id)}
                            isLoading={loadingStates.drivers}
                            isDisabled={isFormDisabled}
                            placeholder="Seleccionar…"
                            isClearable
                        />
                    </Grid>
                )}

                <Grid size={{ xs: 12, md: 4 }} data-error={errores?.truck_id ? '' : undefined}>
                    <Typography variant="caption" display="block" color="textSecondary" mb={0.5}>
                        Camión (Truck)
                    </Typography>
                    <SelectorBusqueda
                        value={formData.truck_id ? { value: formData.truck_id, label: formData.truck_unidad || `ID: ${formData.truck_id}` } : null}
                        onChange={(sel) => {
                            handleFormChange('truck_id', sel?.value || '');
                            const detail = options.trucks.find(t => t.truck_id === sel?.value);
                            handleFormChange('truck_unidad', detail?.unidad || '');
                        }}
                        recientes="camiones" options={options.trucks}
                        isLoading={loadingStates.trucks}
                        isDisabled={isFormDisabled}
                        placeholder="Seleccionar…"
                        isClearable
                        error={Boolean(errores?.truck_id)}
                    />
                    <MensajeDeCampo error={errores?.truck_id} />
                </Grid>
            </Grid>

            <Box sx={{ mt: 3, pt: 2, borderTop: `1px dashed ${COLOR.BORDE}` }}>
                <Typography variant="subtitle2" gutterBottom>Configuración de caja (Trailer)</Typography>
                <Grid container spacing={2} alignItems="center">
                    <Grid>
                        <Selector
                            valor={trailerType}
                            onChange={handleTrailerTypeChange}
                            deshabilitado={isFormDisabled}
                            opciones={[
                                { valor: 'interna', etiqueta: 'Interna' },
                                { valor: 'externa', etiqueta: 'Externa' },
                            ]}
                        />
                    </Grid>
                    
                    <Grid size={{ xs: 12, md: 6 }}>
                        {trailerType === 'interna' ? (
                            <SelectorBusqueda
                                value={formData.caja_id ? { value: formData.caja_id, label: formData.caja_no_caja || `ID: ${formData.caja_id}` } : null}
                                onChange={(sel) => {
                                    handleFormChange('caja_id', sel?.value || '');
                                    handleFormChange('caja_no_caja', sel?.label || '');
                                }}
                                recientes="cajas" options={options.trailers}
                                isLoading={loadingStates.trailers}
                                isDisabled={isFormDisabled}
                                placeholder="Seleccionar caja interna"
                                isClearable
                            />
                        ) : (
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                <Box sx={{ flexGrow: 1 }}>
                                    <SelectorBusqueda
                                        value={formData.caja_externa_id ? { value: formData.caja_externa_id, label: formData.caja_externa_no_caja || `ID: ${formData.caja_externa_id}` } : null}
                                        onChange={(sel) => {
                                            handleFormChange('caja_externa_id', sel?.value || '');
                                            handleFormChange('caja_externa_no_caja', sel?.label || '');
                                        }}
                                        recientes="cajas_externas" options={options.externalTrailers}
                                        isLoading={loadingStates.externalTrailers}
                                        isDisabled={isFormDisabled}
                                        placeholder="Seleccionar caja externa"
                                        isClearable
                                    />
                                </Box>
                                <Button 
                                    variant="outlined" 
                                    sx={{ minWidth: '40px', px: 0 }} 
                                    onClick={() => setIsModalCajaExternaOpen(true)}
                                    disabled={isFormDisabled}
                                >
                                    +
                                </Button>
                            </Box>
                        )}
                    </Grid>
                </Grid>
            </Box>
        </Paper>
    );
};

export default GeneralTripInfo;