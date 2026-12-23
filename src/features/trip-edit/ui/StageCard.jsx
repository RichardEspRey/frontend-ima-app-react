import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  IconButton,
  Button,
  TextField,
  Chip,
  Divider,
  Stack,
} from '../../../shared/ui/piezas';
import {
  Delete as DeleteIcon,
  AddCircleOutline as AddCircleOutlineIcon,
  UploadFile as UploadFileIcon,
  Download as DownloadIcon,
  DocumentScanner as DocumentScannerIcon,
  Receipt as ReceiptIcon,
} from '../../../shared/ui/iconos';
import { getDocumentUrl, useOrigenes, EtapaVacia as EmptyStage } from '../../../entities/trip';
import { usePermisos, PERMISOS } from '../../../shared/auth';
import { urlSegura } from '../../../shared/security';
import { COLOR } from '../../../shared/ui/tokens';
import { SelectorBusqueda, CampoFecha } from '../../../shared/ui';
import { LADO_ESCANEO, ModalLeerDocumento, cambiosDeEtapa } from '../escaneo';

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
                <a href={urlSegura(getDocumentUrl(doc, apiHost))} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: COLOR.INFO }}>
                    {doc.fileName}
                </a>
                {doc.vencimiento && ` (V: ${doc.vencimiento})`}
            </Typography>
        )}
    </Box>
);

/**
 * El título de una bodega con el botón para llenarla desde un documento.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.etiqueta El título.
 * @param {Function} props.onLeer Abre el lector.
 * @param {boolean} props.disabled Si el formulario está bloqueado.
 * @returns {object} El encabezado.
 */
const EncabezadoBodega = ({ etiqueta, onLeer, disabled }) => (
    <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="caption" color="textSecondary">{etiqueta}</Typography>
        <Button size="small" startIcon={<DocumentScannerIcon />} onClick={onLeer} disabled={disabled} sx={{ py: 0, textTransform: 'none' }}>
            Leer documento
        </Button>
    </Stack>
);

const EtapaVaciaEditable = (props) => {
    const { data: origenes = [] } = useOrigenes();
    return <EmptyStage {...props} origenes={origenes} />;
};

/**
 * Una etapa en edición, con sus datos, paradas y documentos.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.etapa La etapa.
 * @param {number} props.index Su posición.
 * @param {Function} props.handleStageChange Cambia un campo de la etapa.
 * @param {Function} props.eliminarEtapa Quita la etapa.
 * @param {Function} props.agregarParadaEnRuta Agrega una parada.
 * @param {Function} props.eliminarParadaEnRuta Quita una parada.
 * @param {Function} props.handleStopChange Cambia una parada.
 * @param {Function} props.abrirModal Abre la ventana de archivo.
 * @param {boolean} props.isFormDisabled Si no se puede editar.
 * @param {object} props.options Listas para elegir.
 * @param {object} props.creators Funciones para dar de alta opciones.
 * @param {object} props.loadingStates Qué listas están cargando.
 * @param {string} props.apiHost Dirección base de los archivos.
 * @param {Function} props.handleOpenInvoiceModal Abre el invoice de la etapa.
 * @returns {object} El componente renderizado.
 */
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
    handleOpenInvoiceModal
}) => {
    const { can } = usePermisos();
    const canManageInvoice = can(PERMISOS.VIAJES_INVOICES);
    const [ladoEscaneo, setLadoEscaneo] = useState(null);

    const aplicarEscaneo = (valores) => {
        const { bodegaNueva, campoBodega, cambios } = cambiosDeEtapa(valores, ladoEscaneo);
        if (bodegaNueva) creators.createWarehouse(bodegaNueva, index, campoBodega);
        cambios.forEach(([campo, valor]) => handleStageChange(index, campo, valor));
    };

    const getHeaderInfo = () => {
        switch (etapa.stageType) {
            case 'borderCrossing': return { label: 'Cruce fronterizo', color: COLOR.AVISO_SOLIDO };
            case 'emptyMileage': return { label: 'Etapa vacía', color: COLOR.TENUE };
            default: return { label: 'Viaje normal', color: 'var(--c-2196f3)' };
        }
    };
    const headerInfo = getHeaderInfo();

    return (
        <Paper elevation={0} sx={{ mb: 3, overflow: 'hidden', border: `1px solid ${COLOR.BORDE}` }}>
            <Box sx={{ p: 2, bgcolor: COLOR.LIENZO, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--line)' }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                    <Chip label={index + 1} size="small" style={{ backgroundColor: headerInfo.color, color: COLOR.SOBRE_COLOR, fontWeight: 650 }} />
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
                    <EtapaVaciaEditable etapa={etapa} index={index} updateStage={handleStageChange} />
                ) : (
                    <>
                        <Grid container spacing={2} mb={3}>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography variant="caption" color="textSecondary">Compañía</Typography>
                                <SelectorBusqueda permitirCrear
                                    value={options.companies.find(opt => opt.value === etapa.company_id) || null}
                                    onChange={(sel) => handleStageChange(index, 'company_id', sel?.value || '')}
                                    onCrear={(val) => creators.createCompany(val, index, 'company_id')}
                                    options={options.companies}
                                    isLoading={loadingStates.companies}
                                    isDisabled={isFormDisabled}
                                    placeholder="Seleccionar/crear…"
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Typography variant="caption" color="textSecondary">Dirección viaje</Typography>
                                <SelectorBusqueda
                                    value={etapa.travel_direction ? { value: etapa.travel_direction, label: etapa.travel_direction } : null}
                                    onChange={(sel) => handleStageChange(index, 'travel_direction', sel?.value || '')}
                                    options={[{ value: 'Going Up', label: 'Going Up' }, { value: 'Going Down', label: 'Going Down' }]}
                                    isDisabled={isFormDisabled}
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
                                <EncabezadoBodega etiqueta="Bodega origen" onLeer={() => setLadoEscaneo(LADO_ESCANEO.ORIGEN)} disabled={isFormDisabled} />
                                <SelectorBusqueda permitirCrear
                                    value={options.warehouses.find(opt => opt.value === etapa.warehouse_origin_id) || null}
                                    onChange={(sel) => handleStageChange(index, 'warehouse_origin_id', sel?.value || '')}
                                    onCrear={(val) => creators.createWarehouse(val, index, 'warehouse_origin_id')}
                                    options={options.warehouses}
                                    isLoading={loadingStates.warehouses}
                                    isDisabled={isFormDisabled}
                                    placeholder="Seleccionar/crear…"
                                />
                                <TextField fullWidth placeholder="Ciudad/estado origen" size="small" margin="dense"
                                    value={etapa.origin} onChange={(e) => handleStageChange(index, 'origin', e.target.value)} disabled={isFormDisabled} />
                                <TextField fullWidth placeholder="Zip Code Origen" size="small" margin="dense"
                                    value={etapa.zip_code_origin} onChange={(e) => handleStageChange(index, 'zip_code_origin', e.target.value)} disabled={isFormDisabled} />
                                <Box mt={1}>
                                    <CampoFecha label="Fecha de carga" value={etapa.loading_date} onChange={(date) => handleStageChange(index, 'loading_date', date)} disabled={isFormDisabled} />
                                </Box>
                            </Grid>

                            <Grid size={{ xs: 12, md: 6 }}>
                                <EncabezadoBodega etiqueta="Bodega destino" onLeer={() => setLadoEscaneo(LADO_ESCANEO.DESTINO)} disabled={isFormDisabled} />
                                <SelectorBusqueda permitirCrear
                                    value={options.warehouses.find(opt => opt.value === etapa.warehouse_destination_id) || null}
                                    onChange={(sel) => handleStageChange(index, 'warehouse_destination_id', sel?.value || '')}
                                    onCrear={(val) => creators.createWarehouse(val, index, 'warehouse_destination_id')}
                                    options={options.warehouses}
                                    isLoading={loadingStates.warehouses}
                                    isDisabled={isFormDisabled}
                                    placeholder="Seleccionar/crear…"
                                />
                                <TextField fullWidth placeholder="Ciudad/estado destino" size="small" margin="dense"
                                    value={etapa.destination} onChange={(e) => handleStageChange(index, 'destination', e.target.value)} disabled={isFormDisabled} />
                                <TextField fullWidth placeholder="Zip Code Destino" size="small" margin="dense"
                                    value={etapa.zip_code_destination} onChange={(e) => handleStageChange(index, 'zip_code_destination', e.target.value)} disabled={isFormDisabled} />
                                <Box mt={1}>
                                    <CampoFecha label="Fecha de entrega" value={etapa.delivery_date} onChange={(date) => handleStageChange(index, 'delivery_date', date)} disabled={isFormDisabled} />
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
                                        href={urlSegura(etapa.invoice_file_path ? `${apiHost}/${etapa.invoice_file_path}` : undefined)}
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
                            <Box sx={{ mt: 3, p: 2, bgcolor: COLOR.AVISO_FONDO, borderRadius: 2 }}>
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
                <ModalLeerDocumento
                    abierto={Boolean(ladoEscaneo)}
                    lado={ladoEscaneo || LADO_ESCANEO.ORIGEN}
                    bodegas={options.warehouses}
                    onCerrar={() => setLadoEscaneo(null)}
                    onAplicar={aplicarEscaneo}
                />
            )}
        </Paper>
    );
};

export default StageCard;