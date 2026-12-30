import React, { useState } from 'react';
import { Box, Paper, Typography, Grid, IconButton, Button, TextField, Chip, Divider, Stack } from '@/components/ui/piezas';
import {
  Delete as DeleteIcon, AddCircleOutline as AddCircleOutlineIcon, UploadFile as UploadFileIcon,
  Download as DownloadIcon, DocumentScanner as DocumentScannerIcon, Receipt as ReceiptIcon,
} from '../ui/iconos';
import DocumentScanModal from '../DocumentScanModal';
import EmptyStage from '../TripFormUSA/EmptyStage';
import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import DatePicker from 'react-datepicker';
import { selectStyles, getDocumentUrl } from '../../utils/tripFormConstants';
import { useAuthStore } from '../../store/useAuthStore';

const DocButton = ({ label, doc, onClick, disabled, apiHost }) => (
    <Box sx={{ mb: 1 }}>
        <Typography variant="caption" display="block" fontWeight={500}>{label}</Typography>
        <Button
            variant="outlined"
            size="small"
            startIcon={<UploadFileIcon />}
            onClick={onClick}
            disabled={disabled}
            fullWidth
            sx={{ textTransform: 'none', justifyContent: 'flex-start' }}
        >
            Subir/ver
        </Button>
        {doc && (
            <Typography variant="caption" display="block" sx={{ mt: 0.5, fontStyle: 'italic', wordBreak: 'break-all' }}>
                <a href={getDocumentUrl(doc, apiHost)} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: 'var(--marca-texto)' }}>
                    {doc.fileName}
                </a>
                {doc.vencimiento && ` (V: ${doc.vencimiento})`}
            </Typography>
        )}
    </Box>
);

// Campos de la etapa que llena el lector de documentos, por lado del viaje.
const SCAN_FIELDS = {
    origin: { warehouse: 'warehouse_origin_id', city: 'origin', zip: 'zip_code_origin', date: 'loading_date' },
    destination: { warehouse: 'warehouse_destination_id', city: 'destination', zip: 'zip_code_destination', date: 'delivery_date' },
};

const SectionHeader = ({ label, onScan, disabled }) => (
    <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="caption" color="textSecondary">{label}</Typography>
        <Button size="small" startIcon={<DocumentScannerIcon />} onClick={onScan} disabled={disabled} sx={{ py: 0, textTransform: 'none' }}>
            Leer documento
        </Button>
    </Stack>
);

const StageCard = ({
    etapa,
    index,
    handleStageChange,
    eliminarEtapa,
    agregarParadaEnRuta,
    eliminarParadaEnRuta,
    handleStopChange,
    abrirModal,
    isFormDisabled,
    options,
    creators,
    loadingStates,
    apiHost,
    handleOpenInvoiceModal,
    origenes
}) => {
    const user = useAuthStore(state => state.user);
    const userPermissions = useAuthStore(state => state.userPermissions);
    const isAdmin = String(user?.tipo_usuario || '').trim().toLowerCase() === 'admin';
    const canManageInvoice = isAdmin || userPermissions['viajes_invoice_fields'] === true;
    const [scanTarget, setScanTarget] = useState(null); // 'origin' | 'destination' | null

    const applyScan = (values) => {
        const map = SCAN_FIELDS[scanTarget];
        if (values.warehouse) {
            if (values.warehouse.create) creators.createWarehouse(values.warehouse.name, index, map.warehouse);
            else handleStageChange(index, map.warehouse, values.warehouse.value);
        }
        if (values.city) handleStageChange(index, map.city, values.city);
        if (values.zip) handleStageChange(index, map.zip, values.zip);
        if (values.date) handleStageChange(index, map.date, new Date(`${values.date}T12:00:00`));
    };

    const getHeaderInfo = () => {
        switch (etapa.stageType) {
            case 'borderCrossing': return { label: 'Cruce fronterizo', color: 'var(--c-ff9800)' };
            case 'emptyMileage': return { label: 'Etapa vacía', color: 'var(--fg-subtle)' };
            default: return { label: 'Viaje normal', color: 'var(--c-2196f3)' };
        }
    };
    const headerInfo = getHeaderInfo();

    return (
        <Paper elevation={0} sx={{ mb: 3, overflow: 'hidden', border: '1px solid var(--line)' }}>
            <Box sx={{ p: 2, bgcolor: 'var(--surface-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--line)' }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                    <Chip label={index + 1} size="small" style={{ backgroundColor: headerInfo.color, color: '#fff', fontWeight: 650 }} />
                    <Typography variant="subtitle1" fontWeight={600}>
                        {headerInfo.label}
                    </Typography>
                </Stack>
                <Box>
                    {etapa.stageType !== 'emptyMileage' && canManageInvoice && (
                        <Button
                            startIcon={<ReceiptIcon />}
                            size="small"
                            color="primary"
                            variant="outlined"
                            onClick={() => handleOpenInvoiceModal(index)}
                            sx={{ mr: 1, bgcolor: 'var(--surface)' }}
                        >
                            Invoice
                        </Button>
                    )}
                    
                    {(etapa.stageType === 'normalTrip' || etapa.stageType === 'borderCrossing') && (
                        <Button
                            startIcon={<AddCircleOutlineIcon />}
                            size="small"
                            onClick={() => agregarParadaEnRuta(index)}
                            disabled={isFormDisabled}
                            sx={{ mr: 1 }}
                        >
                            Parada
                        </Button>
                    )}
                    <IconButton aria-label="Eliminar" size="small" color="error" onClick={() => eliminarEtapa(index)} disabled={isFormDisabled}>
                        <DeleteIcon />
                    </IconButton>
                </Box>
            </Box>

            <Box sx={{ p: 3 }}>
                {etapa.stageType === 'emptyMileage' ? (
                    <EmptyStage etapa={etapa} index={index} updateStage={handleStageChange} origenes={origenes} />
                ) : (
                    <>
                        <Grid container spacing={2} mb={3}>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography variant="caption" color="textSecondary">Compañía</Typography>
                                <CreatableSelect
                                    value={options.companies.find(opt => opt.value === etapa.company_id) || null}
                                    onChange={(sel) => handleStageChange(index, 'company_id', sel?.value || '')}
                                    onCreateOption={(val) => creators.createCompany(val, index, 'company_id')}
                                    options={options.companies}
                                    isLoading={loadingStates.companies}
                                    isDisabled={isFormDisabled}
                                    styles={selectStyles}
                                    placeholder="Seleccionar/crear…"
                                    formatCreateLabel={(v) => `Crear "${v}"`}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography variant="caption" color="textSecondary">Dirección viaje</Typography>
                                <Select
                                    value={etapa.travel_direction ? { value: etapa.travel_direction, label: etapa.travel_direction } : null}
                                    onChange={(sel) => handleStageChange(index, 'travel_direction', sel?.value || '')}
                                    options={[{ value: 'Going Up', label: 'Going Up' }, { value: 'Going Down', label: 'Going Down' }]}
                                    isDisabled={isFormDisabled}
                                    styles={selectStyles}
                                    placeholder="Seleccionar…"
                                />
                            </Grid>
                            {canManageInvoice && (
                                <Grid size={{ xs: 12, md: 4 }}>
                                    <TextField fullWidth label="CI Number" size="small"
                                        value={etapa.ci_number} onChange={(e) => handleStageChange(index, 'ci_number', e.target.value)} disabled={isFormDisabled}
                                        sx={{ mt: 2.5 }} />
                                </Grid>
                            )}

                            <Grid size={{ xs: 12, md: 6 }}>
                                <SectionHeader label="Bodega origen" onScan={() => setScanTarget('origin')} disabled={isFormDisabled} />
                                <CreatableSelect
                                    value={options.warehouses.find(opt => opt.value === etapa.warehouse_origin_id) || null}
                                    onChange={(sel) => handleStageChange(index, 'warehouse_origin_id', sel?.value || '')}
                                    onCreateOption={(val) => creators.createWarehouse(val, index, 'warehouse_origin_id')}
                                    options={options.warehouses}
                                    isLoading={loadingStates.warehouses}
                                    isDisabled={isFormDisabled}
                                    styles={selectStyles}
                                    placeholder="Seleccionar/crear…"
                                />
                                <TextField fullWidth placeholder="Ciudad/estado origen" size="small" margin="dense"
                                    value={etapa.origin} onChange={(e) => handleStageChange(index, 'origin', e.target.value)} disabled={isFormDisabled} />
                                <TextField fullWidth placeholder="Zip Code Origen" size="small" margin="dense"
                                    value={etapa.zip_code_origin} onChange={(e) => handleStageChange(index, 'zip_code_origin', e.target.value)} disabled={isFormDisabled} />
                                <Box mt={1}>
                                    <Typography variant="caption" color="textSecondary" display="block">Fecha de carga</Typography>
                                    <DatePicker selected={etapa.loading_date} onChange={(date) => handleStageChange(index, 'loading_date', date)}
                                        dateFormat="dd/MM/yyyy" placeholderText="Fecha carga" className="form-input" disabled={isFormDisabled} />
                                </Box>
                            </Grid>

                            <Grid size={{ xs: 12, md: 6 }}>
                                <SectionHeader label="Bodega destino" onScan={() => setScanTarget('destination')} disabled={isFormDisabled} />
                                <CreatableSelect
                                    value={options.warehouses.find(opt => opt.value === etapa.warehouse_destination_id) || null}
                                    onChange={(sel) => handleStageChange(index, 'warehouse_destination_id', sel?.value || '')}
                                    onCreateOption={(val) => creators.createWarehouse(val, index, 'warehouse_destination_id')}
                                    options={options.warehouses}
                                    isLoading={loadingStates.warehouses}
                                    isDisabled={isFormDisabled}
                                    styles={selectStyles}
                                    placeholder="Seleccionar/crear…"
                                />
                                <TextField fullWidth placeholder="Ciudad/estado destino" size="small" margin="dense"
                                    value={etapa.destination} onChange={(e) => handleStageChange(index, 'destination', e.target.value)} disabled={isFormDisabled} />
                                <TextField fullWidth placeholder="Zip Code Destino" size="small" margin="dense"
                                    value={etapa.zip_code_destination} onChange={(e) => handleStageChange(index, 'zip_code_destination', e.target.value)} disabled={isFormDisabled} />
                                <Box mt={1}>
                                    <Typography variant="caption" color="textSecondary" display="block">Fecha de entrega</Typography>
                                    <DatePicker selected={etapa.delivery_date} onChange={(date) => handleStageChange(index, 'delivery_date', date)}
                                        dateFormat="dd/MM/yyyy" placeholderText="Fecha entrega" className="form-input" disabled={isFormDisabled} />
                                </Box>
                            </Grid>

                            {canManageInvoice && (
                                <Grid size={{ xs: 6, md: 3 }}>
                                    <TextField fullWidth label="Tarifa (Rate)" type="number" size="small"
                                        value={etapa.rate_tarifa} onChange={(e) => handleStageChange(index, 'rate_tarifa', e.target.value)} disabled={isFormDisabled} />
                                </Grid>
                            )}
                            {canManageInvoice && (
                                <Grid size={{ xs: 6, md: 3 }}>
                                    <TextField
                                        fullWidth
                                        label="Invoice Number"
                                        size="small"
                                        value={etapa.invoice_number || ''}
                                        onChange={(e) => handleStageChange(index, 'invoice_number', e.target.value)}
                                        disabled={isFormDisabled}
                                    />
                                </Grid>
                            )}
                            <Grid size={{ xs: 6, md: 3 }}>
                                <TextField fullWidth label="Millas cortas" type="number" size="small"
                                    value={etapa.millas_pcmiller} onChange={(e) => handleStageChange(index, 'millas_pcmiller', e.target.value)} disabled={isFormDisabled} />
                            </Grid>
                            <Grid size={{ xs: 6, md: 3 }}>
                                <TextField fullWidth label="Millas prácticas" type="number" size="small"
                                    value={etapa.millas_pcmiller_practicas} onChange={(e) => handleStageChange(index, 'millas_pcmiller_practicas', e.target.value)} disabled={isFormDisabled} />
                            </Grid>
                            {canManageInvoice && (
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" display="block" fontWeight={500}>Invoice generado (PDF)</Typography>
                                    <Button
                                        variant="outlined"
                                        size="small"
                                        color={etapa.invoice_file_path ? 'success' : 'inherit'}
                                        startIcon={<DownloadIcon />}
                                        component="a"
                                        href={etapa.invoice_file_path ? `${apiHost}/${etapa.invoice_file_path}` : undefined}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        disabled={!etapa.invoice_file_path}
                                        fullWidth
                                        sx={{ textTransform: 'none', justifyContent: 'flex-start' }}
                                    >
                                        {etapa.invoice_file_path ? 'Ver invoice' : 'Invoice no generado aún'}
                                    </Button>
                                </Grid>
                            )}
                            <Grid size={{ xs: 12 }}>
                                <TextField fullWidth label="Comentarios" multiline size="small"
                                    value={etapa.comments} onChange={(e) => handleStageChange(index, 'comments', e.target.value)} disabled={isFormDisabled}  
                                    minRows={4}
                                />
                            </Grid>
                        </Grid>

                        <Divider sx={{ my: 2 }} />

                        <Typography variant="subtitle2" gutterBottom>Documentación</Typography>
                        <Grid container spacing={2}>
                            {etapa.documentos && (
                                <>
                                    {Object.entries(etapa.documentos).map(([docKey, docValue]) => {

                                        if (['ima_invoice', 'ci'].includes(docKey) && !canManageInvoice) return null;

                                        const isNormalTrip = etapa.stageType === 'normalTrip';
                                        const isAllowedInNormal = ['ima_invoice', 'bl', 'bl_firmado', 'ci', 'qr_manifesto', 'carta_porte', 'fianza'].includes(docKey);
                                        const shouldDisable = isFormDisabled || (isNormalTrip && !isAllowedInNormal);

                                        return (
                                            <Grid size={{ xs: 6, sm: 4, md: 3 }} key={docKey}>
                                                <DocButton
                                                    label={docKey.replace(/_/g, ' ').toUpperCase()}
                                                    doc={docValue}
                                                    onClick={() => abrirModal(docKey, index)}
                                                    disabled={shouldDisable} 
                                                    apiHost={apiHost}
                                                />
                                            </Grid>
                                        );
                                    })}

                                    {(etapa.stageType === 'borderCrossing'|| etapa.stageType === 'normalTrip') && (
                                        <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                                            <TextField
                                                fullWidth
                                                label="Cita entrega"
                                                type="time"
                                                size="small"
                                                InputLabelProps={{ shrink: true }}
                                                value={etapa.time_of_delivery || ''}
                                                onChange={(e) => handleStageChange(index, 'time_of_delivery', e.target.value)}
                                                disabled={isFormDisabled}
                                            />
                                        </Grid>
                                    )}
                                </>
                            )}

                        </Grid>

                        {Array.isArray(etapa.stops_in_transit) && etapa.stops_in_transit.length > 0 && (
                            <Box sx={{ mt: 3, p: 2, bgcolor: 'var(--c-fff3e0)', borderRadius: 2 }}>
                                <Typography variant="subtitle2" gutterBottom color="warning.dark">Paradas en ruta ({etapa.stops_in_transit.length})</Typography>
                                {etapa.stops_in_transit.map((stop, stopIndex) => (
                                    <Paper key={stop.stop_id || `stop-${stopIndex}`} sx={{ p: 2, mb: 1, position: 'relative' }}>
                                        <IconButton aria-label="Eliminar" size="small" sx={{ position: 'absolute', top: 5, right: 5 }} onClick={() => eliminarParadaEnRuta(index, stopIndex)} disabled={isFormDisabled}>
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                        <Grid container spacing={2}>
                                            <Grid size={{ xs: 12, sm: 6 }}>
                                                <TextField fullWidth label={`Destino parada #${stopIndex + 1}`} size="small" placeholder="Ciudad, Estado, Zip"
                                                    value={stop.location} onChange={(e) => handleStopChange(index, stopIndex, 'location', e.target.value)} disabled={isFormDisabled} />
                                            </Grid>
                                            <Grid size={{ xs: 6, sm: 3 }}>
                                                <TextField fullWidth label="Hora entrega" type="time" size="small" InputLabelProps={{ shrink: true }}
                                                    value={stop.time_of_delivery || ''} onChange={(e) => handleStopChange(index, stopIndex, 'time_of_delivery', e.target.value)} disabled={isFormDisabled} />
                                            </Grid>
                                            <Grid size={{ xs: 6, sm: 3 }}>
                                                <DocButton label="BL firmado (parada)" doc={stop.bl_firmado_doc} onClick={() => abrirModal('bl_firmado_doc', index, stopIndex)} disabled={isFormDisabled} apiHost={apiHost} />
                                            </Grid>
                                        </Grid>
                                    </Paper>
                                ))}
                            </Box>
                        )}
                    </>
                )}
            </Box>

            {etapa.stageType !== 'emptyMileage' && (
                <DocumentScanModal
                    open={!!scanTarget}
                    target={scanTarget || 'origin'}
                    onClose={() => setScanTarget(null)}
                    warehouseOptions={options.warehouses}
                    onApply={applyScan}
                />
            )}
        </Paper>
    );
};

export default StageCard;