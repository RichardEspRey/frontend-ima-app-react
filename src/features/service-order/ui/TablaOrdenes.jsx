import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  TextField,
  Box,
  Typography,
  Stack,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Autocomplete,
  Tooltip,
} from '../../../shared/ui/piezas';
import { useNavigate } from 'react-router-dom';
import { Refresh as RefreshIcon, DeleteSweep as DeleteSweepIcon } from '../../../shared/ui/iconos';

import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';

import { FilaOrden } from './FilaOrden';
import {
    HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX, CARD_SX,
    SECTION_LABEL_SX, PAGINATION_BOX_SX, GHOST_BTN_SX, ICON_BTN_SX,
} from '../../../shared/ui/estilos';
import { COLOR } from '../../../shared/ui/tokens';
import {
    ORIGENES_SERVICIO, conOrigenes, etiquetaUnidad, nombreUnidad, obtenerOrigenesServicio, ordenTieneOrigen,
    recortarPorReparacion, reparacionesDeOrdenes, useEliminarOrden,
} from '../../../entities/service-order';
import { useSesion } from '../../../shared/auth';
import { FilasEsqueleto, Paginacion, CampoFecha, notify } from '../../../shared/ui';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

const apiHost = import.meta.env.VITE_API_HOST;

/**
 * Tabla de órdenes de servicio con sus servicios desplegables.
 *
 * Es la otra pestaña de la pantalla de órdenes. Las órdenes llegan con sus
 * servicios ya anidados desde la API, así que expandir una fila no dispara otra
 * petición.
 *
 * @returns {object} La tabla renderizada.
 */
const TablaOrdenes = () => {
    const navigate = useNavigate();
    const { usuario } = useSesion();
    const eliminar = useEliminarOrden();
    
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    const [filterId, setFilterId] = useState('');
    const [filterTruck, setFilterTruck] = useState('');
    const [filterMaintenance, setFilterMaintenance] = useState('All');
    const [filterRepair, setFilterRepair] = useState('');
    const [filterOrigen, setFilterOrigen] = useState('');
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    const reparaciones = useMemo(() => reparacionesDeOrdenes(orders), [orders]);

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
        const confirmado = await notify.confirmar({
            titulo: `¿Eliminar la orden #${order.id_orden}?`,
            mensaje: `Se borra la orden de ${etiquetaUnidad(order) || 'sin unidad'} con sus ${order.servicios_totales ?? (order.servicios || []).length} servicio(s).`,
            detalle: {
                lista: [
                    'Las reparaciones que atendía regresan a pendientes.',
                    'Si generó un gasto, ese se queda en el Administrador de Gastos.',
                ],
            },
            confirmar: 'Sí, eliminar',
        });
        if (!confirmado) return;

        try {
            await eliminar.mutateAsync({ ordenId: order.id_orden, usuarioId: usuario?.id });
            notify.exito(`Orden #${order.id_orden} eliminada.`);
            fetchOrders();
        } catch (error) {
            notify.error(error);
        }
    };

    const filteredOrders = useMemo(() => {
        return orders.map((o) => recortarPorReparacion(o, filterRepair)).filter(Boolean).filter((o) => {
            if (filterId.trim()) {
                if (!String(o.id_orden).includes(filterId.trim())) return false;
            }

            if (filterTruck.trim()) {
                const unidad = nombreUnidad(o).trim().toLowerCase();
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
                    
                    <Grid size={{ xs: 6, sm: 4, md: 2 }}>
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

                    <Grid size={{ xs: 6, sm: 4, md: 2 }}>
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

                    <Grid size={{ xs: 12, sm: 6, md: 2 }}>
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

                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                            <CampoFecha
                                value={startDate}
                                onChange={(date) => { setStartDate(date); setPage(0); }}
                                customInput={<TextField size="small" fullWidth label="Desde" />}
                            />
                            <CampoFecha
                                value={endDate}
                                onChange={(date) => { setEndDate(date); setPage(0); }}
                                customInput={<TextField size="small" fullWidth label="Hasta" />}
                            />
                        </Stack>
                    </Grid>

                    <Grid size={{ xs: 12 }} display="flex" justifyContent="flex-end" gap={1}>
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
                            <FilasEsqueleto columnas={10} filas={Math.min(rowsPerPage, 10)} />
                        ) : filteredOrders.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={12} align="center" sx={{ py: 6 }}>
                                    <Typography variant="body2" color={COLOR.APAGADO} fontWeight={600}>
                                        No se encontraron órdenes.
                                    </Typography>
                                    <Typography variant="caption" color={COLOR.TENUE}>
                                        Ajusta los filtros o crea una nueva orden.
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredOrders
                                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                                .map((order) => (
                                    <FilaOrden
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
                <Paginacion
                    pagina={page}
                    porPagina={rowsPerPage}
                    total={filteredOrders.length}
                    onPagina={setPage}
                    onPorPagina={(cuantas) => { setRowsPerPage(cuantas); setPage(0); }}
                    tamanos={[10, 25, 50]}
                />
            </Box>
        </Box>
    );
};

export default TablaOrdenes;