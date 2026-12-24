import React, { useState, useEffect } from 'react';
import {
    Box, Typography, Paper, Button, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, IconButton, Chip, Stack
} from '@/components/ui/piezas';
import { FilasCargando } from '@/components/ui/cargando';
import { Add as AddIcon, Edit as EditIcon, PictureAsPdf as PictureAsPdfIcon } from '../components/ui/iconos';
import { fechaCorta } from '../utils/fechas';
import RoadRepairModal from '../components/RoadRepairModal';
import {
    PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, HEADER_ROW_SX, HEADER_CELL_SX,
    TABLE_CONTAINER_SX, DARK_BTN_SX, CHIP_SX, CHIP_DANGER_SX, ICON_BTN_SX,
    CELL_STRONG_SX, CELL_MUTED_SX,
} from '../styles/estilosTabla';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

const apiHost = import.meta.env.VITE_API_HOST;

const money = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

const RoadRepairsAdmin = ({ embedded = false }) => {
    const [repairs, setRepairs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fallo, setFallo] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedRepair, setSelectedRepair] = useState(null);

    const fetchRepairs = async () => {
        setLoading(true);
        try {
            const fd = new FormData();
            fd.append('op', 'getAll');
            const res = await fetch(`${apiHost}/roadside_repairs.php`, { method: 'POST', body: fd });
            const data = await res.json();
            if (data.status === 'success') {
                setRepairs(data.data);
                setFallo(false);
            } else setFallo(true);
        } catch (error) { console.error('Error al cargar las reparaciones:', error); setFallo(true); } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRepairs();
    }, []);

    const handleOpenModal = (repair = null) => {
        setSelectedRepair(repair);
        setModalOpen(true);
    };

    const handleCloseModal = () => {
        setModalOpen(false);
        setSelectedRepair(null);
    };

    const handleSuccess = () => {
        handleCloseModal();
        fetchRepairs(); 
    };

    const paginas = usePaginacion(repairs);
    return (
        <Box sx={embedded ? undefined : PAGE_SHELL_SX}>
            <style>{`.swal2-container { z-index: 2000 !important; }`}</style>
            <Stack
                direction="row" justifyContent="space-between" alignItems="flex-end"
                mb={4} flexWrap="wrap" gap={2}
            >
                <Box>
                    <Typography variant="overline" sx={PAGE_OVERLINE_SX}>
                        Safety · Reparaciones
                    </Typography>
                    <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
                        Reparaciones en carretera
                    </Typography>
                </Box>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenModal()} sx={DARK_BTN_SX}>
                    Agregar reparación
                </Button>
            </Stack>

            {fallo && <CargaFallida que="las reparaciones" hayDatos={repairs.length > 0} cargando={loading} onReintentar={fetchRepairs} />}

            <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
                <Table size="small">
                    <TableHead>
                        <TableRow sx={HEADER_ROW_SX}>
                            <TableCell sx={HEADER_CELL_SX}>ID</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Camión</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Viaje asociado</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Costo Rep.</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Costo Ref.</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Total</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Documentos</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Acciones</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loading ? (
                            <FilasCargando columnas={9} />
                        ) : repairs.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                                    <Typography variant="body2" color="var(--fg-subtle)" fontWeight={600}>
                                        {fallo ? 'Sin datos por mostrar.' : 'No hay reparaciones registradas.'}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            paginas.visibles.map((row) => (
                                <TableRow key={row.id_reparacion} hover>
                                    <TableCell sx={CELL_MUTED_SX}>{row.id_reparacion}</TableCell>
                                    <TableCell sx={CELL_MUTED_SX}>{fechaCorta(row.fecha_suceso)}</TableCell>
                                    <TableCell sx={CELL_STRONG_SX}>{row.nombre_camion}</TableCell>
                                    <TableCell>
                                        {row.formatted_trip ? (
                                            <Chip
                                                label={row.formatted_trip}
                                                size="small"
                                                sx={{ ...CHIP_SX, bgcolor: 'var(--indigo-50)', color: 'var(--indigo-700)', border: '1px solid var(--indigo-100)' }}
                                            />
                                        ) : (
                                            <Typography variant="caption" color="var(--fg-subtle)">No asociado</Typography>
                                        )}
                                    </TableCell>
                                    <TableCell align="right" sx={CELL_MUTED_SX}>{money(row.costo_reparacion)}</TableCell>
                                    <TableCell align="right" sx={CELL_MUTED_SX}>{money(row.costo_refacciones)}</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 650, color: 'var(--fg)' }}>
                                        {money(row.total)}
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

            <RoadRepairModal
                open={modalOpen}
                onClose={handleCloseModal}
                onSuccess={handleSuccess}
                editData={selectedRepair}
                onDocumentsChanged={fetchRepairs}
            />
        </Box>
    );
};

export default RoadRepairsAdmin;