import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
    Button, TablePagination, TextField, Box, Typography, 
    Stack, Grid, FormControl, InputLabel, Select, MenuItem, IconButton, Autocomplete, Tooltip
} from '@/components/ui/piezas';
import { FilasCargando } from '@/components/ui/cargando';
import { useNavigate } from 'react-router-dom';
import Swal from '@/components/ui/dialogo';
import { Refresh as RefreshIcon, DeleteSweep as DeleteSweepIcon } from '../components/ui/iconos';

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
import { contar } from '@/utils/plural';
import { CargaFallida } from '@/components/ui/cargaFallida';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

const apiHost = import.meta.env.VITE_API_HOST;

const ServiceOrderAdmin = () => {
    const navigate = useNavigate();
    const usuario = useAuthStore(estado => estado.user);
    
    // --- ESTADOS DE DATOS ---
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fallo, setFallo] = useState(false);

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
                setFallo(false);
            } else {
                setFallo(true);
            }
        } catch (error) {
            console.error('Error al cargar las órdenes de servicio:', error);
            setFallo(true);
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
            html: `Se eliminará la orden de ${unidad} con ${contar(order.servicios_totales ?? (order.servicios || []).length, 'servicio')}.<br/>`
                + 'Sus reparaciones regresan a pendientes. El gasto generado, si existe, se conserva.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#c62828',
        });
        if (!confirmacion.isConfirmed) return;

        try {
            await eliminarOrden({ idOrden: order.id_orden, usuarioId: usuario?.id });
            Swal.fire({ toast: true, position: 'bottom-end', icon: 'success', title: `Orden #${order.id_orden} eliminada`, showConfirmButton: false, timer: 2000 });
            fetchOrders();
        } catch (error) {
            Swal.fire('No se pudo completar la operación', mensajeDeError(error), 'error');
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
            <Paper elevation={0} sx={{ ...CARD_SX, mb: 2, p: 2 }}>
                
                <Grid container spacing={2} alignItems="flex-end">
                    
                    <Grid size={{ xs: 6, sm: 4, md: 1.5 }}>
                        <TextField
                            label="ID orden"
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
                            placeholder="Ej. 101"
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
                                <TextField {...params} label="Tipo reparación" placeholder="Ej. frenos" />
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
                                isClearable
                                customInput={<TextField size="small" fullWidth label="Hasta" />}
                            />
                        </Stack>
                    </Grid>

                    <Grid size={{ xs: 12, md: 'grow' }} display="flex" justifyContent="flex-end" gap={1}>
                        <Button onClick={clearFilters}>Limpiar</Button>
                        <Button
                            variant="outlined"
                            onClick={fetchOrders}
                            startIcon={<RefreshIcon />}
                        >
                            Refrescar
                        </Button>
                    </Grid>

                </Grid>
            </Paper>

            {fallo && <CargaFallida que="las órdenes de servicio" hayDatos={orders.length > 0} cargando={loading} onReintentar={fetchOrders} />}

            <TableContainer fijarUltima component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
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
                            <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Acciones</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {loading ? (
                            <FilasCargando columnas={12} />
                        ) : filteredOrders.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={12} align="center" sx={{ py: 6 }}>
                                    <Typography variant="body2" color="var(--fg-subtle)" fontWeight={600}>
                                        {fallo && orders.length === 0 ? 'Sin datos por mostrar.' : 'No se encontraron órdenes.'}
                                    </Typography>
                                    {!(fallo && orders.length === 0) && <Typography variant="caption" color="var(--fg-subtle)">Ajusta los filtros o crea una orden.</Typography>}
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