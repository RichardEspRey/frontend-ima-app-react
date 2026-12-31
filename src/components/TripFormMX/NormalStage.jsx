import React from 'react';
import { Grid, Typography, Paper, Stack, TextField, Divider, Box, Autocomplete } from '@/components/ui/piezas';
import { Flag as FlagIcon, Place as PlaceIcon } from '../ui/iconos';
import { format } from 'date-fns';
import { marcaDeError } from '../../utils/primerError';
import SelectWrapper from '../SelectWrapper'; 
import StopsSection from './StopsSection';
import { ListaDocumentos } from '../documentos/ListaDocumentos';
import { nombreDocumento } from '../../utils/documentosViaje';

const NormalStage = ({ 
    etapa, index, updateStage, handleEtapaChange, 
    companyOptions, warehouseOptions, 
    handleCreateCompany, handleCreateWarehouse, 
    loadingStates, 
    addStop, removeStop, updateStop, openDocModal,
    origenes, errores
}) => {
    return (
        <Grid container spacing={3}>
            {/* Compañía */}
            <Grid size={{ xs: 12, md: 4 }}>
                <Typography variant="caption" fontWeight={600}>Compañía</Typography>
                <SelectWrapper
                    label="Company:" isCreatable
                    value={companyOptions.find(c => c.value === etapa.company_id) || null}
                    onChange={(selected) => handleEtapaChange(index, 'company_id', selected ? selected.value : '')}
                    onCreateOption={(inputValue) => handleCreateCompany(inputValue, index)}
                    recientes="companias" options={companyOptions} placeholder="Seleccionar o crear compañía"
                    isLoading={loadingStates.companies || loadingStates.creatingCompany}
                    formatCreateLabel={(inputValue) => `Crear compañía: "${inputValue}"`} error={errores?.company_id}
                />
            </Grid>

            {/* ORIGEN */}
            <Grid size={{ xs: 12, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, height: '100%', bgcolor: 'var(--surface-3)' }}>
                    <Typography variant="subtitle2" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <PlaceIcon fontSize="small" /> ORIGEN
                    </Typography>
                    
                    <Stack spacing={2}>
                        {/* 🚨 Autocomplete inteligente para Origen y Zip Code */}
                        <Autocomplete
                            freeSolo
                            options={origenes || []}
                            getOptionLabel={(option) => typeof option === 'string' ? option : option.nombre}
                            value={etapa.origin || ''}
                            onChange={(event, newValue) => {
                                // Si el usuario selecciona una opción del catálogo
                                if (newValue && typeof newValue === 'object') {
                                    updateStage(index, 'origin', newValue.nombre);
                                    updateStage(index, 'zip_code_origin', newValue.zip_code);
                                } else {
                                    // Si el usuario escribe algo libre o lo borra
                                    updateStage(index, 'origin', newValue || '');
                                }
                            }}
                            renderInput={(params) => (
                                <TextField 
                                    {...params} 
                                    label="Ciudad origen" 
                                    size="small" 
                                    fullWidth 
                                    placeholder="Ej. Nuevo Laredo, Tamps"
                                    onChange={(e) => updateStage(index, 'origin', e.target.value)} // Permite escritura libre
                                />
                            )}
                        />

                        <Stack direction="row" spacing={1}>
                            <TextField 
                                label="Zip Code" 
                                size="small" 
                                sx={{ width: 110 }} 
                                value={etapa.zip_code_origin || ''} 
                                onChange={e => updateStage(index, 'zip_code_origin', e.target.value)} 
                            />
                            <TextField 
                                label="Fecha de salida" 
                                type="date" 
                                InputLabelProps={{ shrink: true }} 
                                size="small" 
                                fullWidth 
                                value={etapa.date_of_departure ? format(etapa.date_of_departure, 'yyyy-MM-dd') : ''} 
                                onChange={e => updateStage(index, 'date_of_departure', e.target.value ? new Date(e.target.value + 'T12:00:00') : null)} 
                            />
                        </Stack>
                    </Stack>
                </Paper>
            </Grid>

            {/* DESTINO */}
            <Grid size={{ xs: 12, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                    <Typography variant="subtitle2" color="error" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <FlagIcon fontSize="small" /> DESTINO
                    </Typography>
                    <Stack spacing={2}>
                        <Box>
                            <Typography variant="caption">Bodega</Typography>
                            <SelectWrapper
                                label="Destination Warehouse:" isCreatable
                                value={warehouseOptions.find(w => w.value === etapa.warehouse_destination_id) || null}
                                onChange={(selected) => handleEtapaChange(index, 'warehouse_destination_id', selected ? selected.value : '')}
                                onCreateOption={(inputValue) => handleCreateWarehouse(inputValue, index, 'warehouse_destination_id')}
                                recientes="bodegas" options={warehouseOptions} placeholder="Seleccionar o crear bodega destino"
                                isLoading={loadingStates.warehouses || loadingStates.creatingWarehouse}
                                formatCreateLabel={(inputValue) => `Crear bodega: "${inputValue}"`} error={errores?.warehouse_destination_id}
                            />
                        </Box>
                        <Stack direction="row" spacing={1}>
                            <TextField label="Ciudad" fullWidth size="small" value={etapa.destination} onChange={e => updateStage(index, 'destination', e.target.value)} {...marcaDeError(errores?.destination)} />
                            <TextField label="Zip" size="small" sx={{ width: 100 }} value={etapa.zip_code_destination} onChange={e => updateStage(index, 'zip_code_destination', e.target.value)} />
                        </Stack>
                        <Stack direction="row" spacing={1}>
                            <TextField label="Fecha entrega" type="date" InputLabelProps={{ shrink: true }} size="small" fullWidth value={etapa.delivery_date ? format(etapa.delivery_date, 'yyyy-MM-dd') : ''} onChange={e => updateStage(index, 'delivery_date', e.target.value ? new Date(e.target.value + 'T12:00:00') : null)} />
                            <TextField label="Hora entrega" type="time" InputLabelProps={{ shrink: true }} size="small" fullWidth value={etapa.time_of_delivery || ''} onChange={e => updateStage(index, 'time_of_delivery', e.target.value)} />
                        </Stack>
                    </Stack>
                </Paper>
            </Grid>

            <StopsSection stops={etapa.stops_in_transit} stageIndex={index} updateStop={updateStop} removeStop={removeStop} openDocModal={openDocModal} />

            <Grid size={{ xs: 12 }}><Divider /></Grid>
            
            <Grid size={{ xs: 12 }}>
                <ListaDocumentos
                    titulo="Documentación"
                    documentos={['carta_porte', 'fianza', 'qr_manifesto'].map((id) => ({ id, etiqueta: nombreDocumento(id), doc: etapa.documentos[id] }))}
                    onSubir={(docKey) => openDocModal(index, docKey)}
                />
            </Grid>
        </Grid>
    );
};

export default NormalStage;