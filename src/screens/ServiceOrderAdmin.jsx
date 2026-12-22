import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
    Button, TablePagination, TextField, Box, Typography, CircularProgress,
    Stack, Grid, FormControl, InputLabel, Select, MenuItem, IconButton, Autocomplete, Tooltip
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';

import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';

import {
    ORIGENES_SERVICIO, conOrigenes, ordenTieneOrigen, recortarPorReparacion, reparacionesDeOrdenes,
} from '../utils/ordenesServicio';
import { OrderRow } from '../components/OrderRow';
import { useAuthStore } from '../store/useAuthStore';
import { eliminarOrden, obtenerOrigenesServicio } from '../services/mantenimiento';
import {
    HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX, CARD_SX,
    SECTION_LABEL_SX, PAGINATION_BOX_SX, PAGINATION_SX, GHOST_BTN_SX, ICON_BTN_SX,
} from '../styles/estilosTabla';
import { mensajeDeError } from '../utils/errores';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

const apiHost = import.meta.env.VITE_API_HOST;

const ServiceOrderAdmin = () => {
    const navigate = useNavigate();
    const usuario = useAuthStore(estado => estado.user);
    
    // --- ESTADOS DE DATOS ---
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- ESTADOS DE FILTROS ---
    const [filterId, setFilterId] = useState(''); // <--- NUEVO
    const [filterTruck, setFilterTruck] = useState('');
    const [filterMaintenance, setFilterMaintenance] = useState('All');
    const [filterRepair, setFilterRepair] = useState('');
    const [filterOrigen, setFilterOrigen] = useState('');
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);

    // Paginación
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    const reparaciones = useMemo(() => reparacionesDeOrdenes(orders), [orders]);

    // --- FETCH ---
    const fetchOrders = useCallback(async () => {
        setLoading(true);
        const formData = new FormData();
        formData.append('op', 'getAllOrdersWithDetails');
        try {
            const [response, origenes] = await Promise.all([
                fetch(`${apiHost}/service_order.php`, { method: 'POST', body: formData }),
                obtenerOrigenesServicio().catch((error) => {
                    console.error('Error al cargar el mantenimiento realizado:', error);
                    return new Map();
                }),
            ]);
            const result = await response.json();
            if (result.status === 'success' && Array.isArray(result.data)) {
                setOrders(conOrigenes(result.data, origenes));
            } else {
                setOrders([]);
            }
        } catch (error) {
            console.error('Error al cargar las órdenes de servicio:', error);
            setOrders([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);
    
    const handleDeleteOrder = async (order) => {
        const unidad = order.nombre_camion || (order.nombre_caja ? `caja ${order.nombre_caja}` : 'sin unidad');
        const confirmacion = await Swal.fire({
            title: `¿Eliminar la orden #${order.id_orden}?`,
            html: `Se borra la orden de ${unidad} con sus ${order.servicios_totales ?? (order.servicios || []).length} servicio(s).<br/>`
                + 'Las reparaciones que atendía regresan a pendientes. Si generó un gasto, '
                + 'ese se queda en el Administrador de Gastos.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#dc2626',
        });
        if (!confirmacion.isConfirmed) return;

        try {
            await eliminarOrden({ idOrden: order.id_orden, usuarioId: usuario?.id });
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Orden #${order.id_orden} eliminada`, showConfirmButton: false, timer: 2000 });
            fetchOrders();
        } catch (error) {
            Swal.fire('Error', mensajeDeError(error), 'error');
        }
    };

    // --- LÓGICA DE FILTRADO ---
    const filteredOrders = useMemo(() => {
        return orders.map((o) => recortarPorReparacion(o, filterRepair)).filter(Boolean).filter((o) => {
            
            if (filterId.trim()) {
                if (!String(o.id_orden).includes(filterId.trim())) return false;
            }

            if (filterTruck.trim()) {
                // Una orden es de un camión o de una caja, así que el filtro busca en
                // la unidad que tenga: si no, las órdenes de remolque nunca aparecerían.
                const unidad = String(o.nombre_camion || o.nombre_caja || '').trim().toLowerCase();
                const filterVal = filterTruck.trim().toLowerCase();
                if (unidad !== filterVal) {
                    return false;
                }
            }

            if (filterMaintenance !== 'All') {
                const servicios = o.servicios || [];
                const hasType = servicios.some(s => 
                    (s.tipo_mantenimiento || '').toLowerCase() === filterMaintenance.toLowerCase()
                );
                if (!hasType) return false;
            }

            if (!ordenTieneOrigen(o, filterOrigen)) return false;

            if (startDate || endDate) {
                const orderDate = dayjs(o.fecha_orden); 
                if (!orderDate.isValid()) return false;

                if (startDate && orderDate.isBefore(dayjs(startDate).startOf('day'))) return false;
                if (endDate && orderDate.isAfter(dayjs(endDate).endOf('day'))) return false;
            }

            return true;
        });
    }, [orders, filterId, filterTruck, filterMaintenance, filterRepair, filterOrigen, startDate, endDate]);

    const handleEditOrder = (orderId) => {
        if (!orderId) return;
        navigate(`/editar-orden/${orderId}`);
    };

    const clearFilters = () => {
        setFilterId('');
        setFilterTruck('');
        setFilterMaintenance('All');
        setFilterRepair('');
        setFilterOrigen('');
        setStartDate(null);
        setEndDate(null);
        setPage(0);
    };

    return (
        <Box>
            <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
                <Typography variant="overline" sx={SECTION_LABEL_SX}>
                    Filtros de Búsqueda
                </Typography>
                
                <Grid container spacing={2} alignItems="center">
                    
                    <Grid size={{ xs: 6, sm: 4, md: 1.5 }}>
                        <TextField
                            label="ID Orden"
                            placeholder="#"
                            variant="outlined"
                            size="small"
                            fullWidth
                            value={filterId}
                            onChange={(e) => { setFilterId(e.target.value); setPage(0); }}
                        />
                    </Grid>

                    <Grid size={{ xs: 6, sm: 4, md: 1.5 }}>
                        <TextField
                            label="Unidad (Exacto)"
                            placeholder="Ej: 101"
                            variant="outlined"
                            size="small"
                            fullWidth
                            value={filterTruck}
                            onChange={(e) => { setFilterTruck(e.target.value); setPage(0); }}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 4, md: 2 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Mantenimiento</InputLabel>
                            <Select
                                value={filterMaintenance}
                                label="Mantenimiento"
                                onChange={(e) => { setFilterMaintenance(e.target.value); setPage(0); }}
                            >
                                <MenuItem value="All">Todos</MenuItem>
                                <MenuItem value="Preventivo">Preventivo</MenuItem>
                                <MenuItem value="Correctivo">Correctivo</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 4, md: 2 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Mantenimiento realizado</InputLabel>
                            <Select
                                value={filterOrigen}
                                label="Mantenimiento realizado"
                                onChange={(e) => { setFilterOrigen(e.target.value); setPage(0); }}
                            >
                                <MenuItem value="">Todos</MenuItem>
                                {ORIGENES_SERVICIO.map((origen) => (
                                    <MenuItem key={origen} value={origen}>{origen}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <Autocomplete
                            freeSolo
                            size="small"
                            options={reparaciones}
                            inputValue={filterRepair}
                            onInputChange={(_, valor) => { setFilterRepair(valor); setPage(0); }}
                            noOptionsText="Ninguna reparación coincide"
                            renderInput={(params) => (
                                <TextField {...params} label="Tipo Reparación" placeholder="Escribe una palabra, ej: frenos" />
                            )}
                        />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                            <DatePicker
                                selected={startDate}
                                onChange={(date) => { setStartDate(date); setPage(0); }}
                                selectsStart
                                startDate={startDate}
                                endDate={endDate}
                                placeholderText="Desde"
                                dateFormat="dd/MM/yyyy"
                                className="form-input-datepicker" 
                                isClearable
                                customInput={<TextField size="small" fullWidth label="Desde" />}
                            />
                            <DatePicker
                                selected={endDate}
                                onChange={(date) => { setEndDate(date); setPage(0); }}
                                selectsEnd
                                startDate={startDate}
                                endDate={endDate}
                                minDate={startDate}
                                placeholderText="Hasta"
                                dateFormat="dd/MM/yyyy"
                                className="form-input-datepicker"
                                isClearable
                                customInput={<TextField size="small" fullWidth label="Hasta" />}
                            />
                        </Stack>
                    </Grid>

                    <Grid size={{ xs: 12, md: 'grow' }} display="flex" justifyContent="flex-end" gap={1}>
                        <Tooltip title="Limpiar filtros">
                            <IconButton onClick={clearFilters} sx={{ ...ICON_BTN_SX, borderRadius: 2 }}>
                                <DeleteSweepIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        <Button
                            variant="outlined"
                            onClick={fetchOrders}
                            startIcon={<RefreshIcon />}
                            sx={{ ...GHOST_BTN_SX, py: 0.75 }}
                        >
                            Refrescar
                        </Button>
                    </Grid>

                </Grid>
            </Paper>

            <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
                <Table size="small" sx={{ minWidth: 1300 }}>
                    <TableHead>
                        <TableRow sx={HEADER_ROW_SX}>
                            <TableCell sx={HEADER_CELL_SX} />
                            <TableCell sx={HEADER_CELL_SX}>ID</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Unidad</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Estatus</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Servicios</TableCell>
                            <TableCell sx={HEADER_CELL_SX}>Descripción</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Mano de obra</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Refacciones</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>T. cambio</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Total</TableCell>
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Acciones</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={12} align="center" sx={{ py: 6 }}>
                                    <CircularProgress size={24} />
                                </TableCell>
                            </TableRow>
                        ) : filteredOrders.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={12} align="center" sx={{ py: 6 }}>
                                    <Typography variant="body2" color="#64748b" fontWeight={600}>
                                        No se encontraron órdenes.
                                    </Typography>
                                    <Typography variant="caption" color="#94a3b8">
                                        Ajusta los filtros o crea una nueva orden.
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredOrders
                                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                                .map((order) => (
                                    <OrderRow
                                        key={order.id_orden}
                                        order={order}
                                        onEdit={handleEditOrder}
                                        onDelete={handleDeleteOrder}
                                    />
                                ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Box sx={PAGINATION_BOX_SX}>
                <TablePagination
                    rowsPerPageOptions={[10, 25, 50]}
                    component="div"
                    count={filteredOrders.length}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={(e, newPage) => setPage(newPage)}
                    onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
                    labelRowsPerPage="Filas por página:"
                    sx={PAGINATION_SX}
                />
            </Box>

        </Box>
    );
};

export default ServiceOrderAdmin;