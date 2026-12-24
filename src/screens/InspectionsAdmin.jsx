import React, { useState, useEffect } from 'react';
import {
    Box, Typography, Paper, Button, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, IconButton, Chip, Stack
} from '@/components/ui/piezas';
import { FilasCargando } from '@/components/ui/cargando';
import { Add as AddIcon, Edit as EditIcon, PictureAsPdf as PictureAsPdfIcon } from '../components/ui/iconos';
import { fechaCorta } from '../utils/fechas';
import InspectionModal from '../components/InspectionModal';
import {
    PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, HEADER_ROW_SX, HEADER_CELL_SX,
    TABLE_CONTAINER_SX, DARK_BTN_SX, CHIP_SX, CHIP_DANGER_SX, ICON_BTN_SX,
    CELL_STRONG_SX, CELL_MUTED_SX,
} from '../styles/estilosTabla';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

const apiHost = import.meta.env.VITE_API_HOST;

const formatMoney = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

const InspectionsAdmin = ({ embedded = false }) => {
    const [inspections, setInspections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fallo, setFallo] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedInspection, setSelectedInspection] = useState(null);

    const fetchInspections = async () => {
        setLoading(true);
        try {
            const fd = new FormData();
            fd.append('op', 'getAll');
            const res = await fetch(`${apiHost}/inspecciones.php`, { method: 'POST', body: fd });
            const data = await res.json();
            if (data.status === 'success') {
                setInspections(data.data);
                setFallo(false);
            } else setFallo(true);
        } catch (error) { console.error('Error al cargar las inspecciones:', error); setFallo(true); } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInspections();
    }, []);

    const handleOpenModal = (inspection = null) => {
        setSelectedInspection(inspection);
        setModalOpen(true);
    };

    const handleCloseModal = () => {
        setModalOpen(false);
        setSelectedInspection(null);
    };

    const handleSuccess = () => {
        handleCloseModal();
        fetchInspections(); 
    };

    const paginas = usePaginacion(inspections);
    return (
        <Box sx={embedded ? undefined : PAGE_SHELL_SX}>
            <style>{`.swal2-container { z-index: 2000 !important; }`}</style>
            <Stack
                direction="row" justifyContent="space-between" alignItems="flex-end"
                mb={4} flexWrap="wrap" gap={2}
            >
                <Box>
                    <Typography variant="overline" sx={PAGE_OVERLINE_SX}>
                        Safety · Inspecciones
                    </Typography>
                    <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
                        Inspecciones
                    </Typography>
                </Box>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenModal()} sx={DARK_BTN_SX}>
                    Agregar inspección
                </Button>
            </Stack>

            {fallo && <CargaFallida que="las inspecciones" hayDatos={inspections.length > 0} cargando={loading} onReintentar={fetchInspections} />}

            <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
                <Table size="small">
                    <TableHead>
                        <TableRow sx={HEADER_ROW_SX}>
                            <TableCell sx={HEADER_CELL_SX}>Folio</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Camión</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Viaje asociado</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Tipo de violación</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Descripción</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Multa IMA</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Multa Driver</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Total</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Documentos</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loading ? (
                            <FilasCargando columnas={11} />
                        ) : inspections.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={11} align="center" sx={{ py: 6 }}>
                                    <Typography variant="body2" color="var(--fg-subtle)" fontWeight={600}>
                                        {fallo ? 'Sin datos por mostrar.' : 'No hay inspecciones registradas.'}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            paginas.visibles.map((row) => (
                                <TableRow key={row.id_inspeccion} hover>
                                    <TableCell sx={CELL_STRONG_SX}>{row.id_inspeccion}</TableCell>
                                    <TableCell sx={CELL_MUTED_SX}>{fechaCorta(row.fecha_inspeccion)}</TableCell>
                                    <TableCell sx={CELL_STRONG_SX}>{row.nombre_camion}</TableCell>
                                    <TableCell>
                                        {row.formatted_trip ? (
                                            <Chip
                                                label={row.formatted_trip}
                                                size="small"
                                                sx={{ ...CHIP_SX, bgcolor: 'var(--indigo-50)', color: 'var(--indigo-700)', border: '1px solid var(--indigo-100)' }}
                                            />
                                        ) : (
                                            <Typography variant="caption" color="var(--fg-subtle)">N/A</Typography>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={row.tipo_violacion}
                                            size="small"
                                            sx={row.tipo_violacion === 'Out of services'
                                                ? CHIP_DANGER_SX
                                                : { ...CHIP_SX, bgcolor: 'var(--amber-50)', color: 'var(--amber-700)', border: '1px solid var(--amber-200)' }}
                                        />
                                    </TableCell>
                                    <TableCell sx={CELL_MUTED_SX}>{row.descripcion}</TableCell>
                                    <TableCell align="right" sx={CELL_MUTED_SX}>{formatMoney(row.multa_ima)}</TableCell>
                                    <TableCell align="right" sx={CELL_MUTED_SX}>{formatMoney(row.multa_driver)}</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 650, color: 'var(--fg)' }}>
                                        {formatMoney(row.total)}
                                    </TableCell>
                                    <TableCell>
                                        {Array.isArray(row.documentos) && row.documentos.length > 0 ? (
                                            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                                                {row.documentos.map((doc) => (
                                                    <Chip
                                                        key={doc.id_doc || doc.file_path}
                                                        icon={<PictureAsPdfIcon />}
                                                        label={doc.file_name || 'Documento'}
                                                        component="a"
                                                        href={doc.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        clickable
                                                        size="small"
                                                        sx={{ ...CHIP_DANGER_SX, maxWidth: 160, '& .ImaChip-icon': { color: 'var(--red-700)' } }}
                                                    />
                                                ))}
                                            </Stack>
                                        ) : (
                                            <Typography variant="caption" color="var(--fg-subtle)">Sin documentos</Typography>
                                        )}
                                    </TableCell>
                                    <TableCell align="center">
                                        <IconButton aria-label="Editar" size="small" onClick={() => handleOpenModal(row)} sx={ICON_BTN_SX}>
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            <Paginacion {...paginas.props} />

            <InspectionModal
                open={modalOpen}
                onClose={handleCloseModal}
                onSuccess={handleSuccess}
                editData={selectedInspection}
                onDocumentsChanged={fetchInspections}
            />
        </Box>
    );
};

export default InspectionsAdmin;