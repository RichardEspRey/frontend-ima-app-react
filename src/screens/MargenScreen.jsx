import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  TablePagination, TextField, Box, Typography, CircularProgress, Stack, Button,
  Tabs, Tab, Collapse, TableSortLabel, Autocomplete, Switch, FormControlLabel, Tooltip
} from '@mui/material';
import InsertChartOutlinedIcon from '@mui/icons-material/InsertChartOutlined';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import Swal from 'sweetalert2';

import { MargenRow } from '../components/MargenRow';
import { MargenCharts } from '../components/Margen/MargenCharts';
import {
  datosGoingUp, millasPracticasTotales, ordenarViajes, siguienteOrden, opcionesUnicas,
} from '../utils/margenColumnas';

const apiHost = import.meta.env.VITE_API_HOST;

const SIN_ORDEN = { campo: null, dir: 'desc' };

const MargenScreen = () => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const [tabValue, setTabValue] = useState(0);
  const [showCharts, setShowCharts] = useState(false);

  const [filtroEstado, setFiltroEstado] = useState(null);
  const [filtroBroker, setFiltroBroker] = useState(null);
  const [orden, setOrden] = useState(SIN_ORDEN);
  const [enMillas, setEnMillas] = useState(false);

  const calculatedTrips = useMemo(() => {
    return trips.map(t => {
      const driverPay = Number(t.driver_subtotal || 0);

      const totalTarifa = Number(t.total_rate || 0);

      const totalDiesel = Number(t.diesel || 0);

      const totalCost = totalDiesel + driverPay;
      const totalMargin = totalTarifa - totalCost;

      const isDieselOk = Number(t.diesel_alerts || 0) === 0;
      const isDriverPaid = Number(t.driver_payment_status || 0) === 1;

      const isCompleted = isDieselOk && isDriverPaid;

      const goingUp = datosGoingUp(t.etapas);

      return {
        ...t,
        trip_id: Number(t.trip_id),
        total_rate: totalTarifa,
        diesel: totalDiesel,
        driver_pay: driverPay,
        totalCost,
        totalMargin,
        isDieselOk,
        isDriverPaid,
        isCompleted,
        brokerGoingUp: goingUp.broker,
        estadoGoingUp: goingUp.estado,
        destinoGoingUp: goingUp.destino,
        millasPracticas: millasPracticasTotales(t.etapas),
      };
    });
  }, [trips]);

  const fetchMarginData = useCallback(async () => {
    setLoading(true);
    try {
        const fdMargen = new FormData();
        fdMargen.append('op', 'residuo_trip');
        const fdVentas = new FormData();
        fdVentas.append('op', 'All_finanzas');

        const [json, jsonVentas] = await Promise.all([
            fetch(`${apiHost}/trips.php`, { method: 'POST', body: fdMargen }).then(r => r.json()),
            fetch(`${apiHost}/formularios.php`, { method: 'POST', body: fdVentas }).then(r => r.json()),
        ]);

        if (json.status === 'success' && Array.isArray(json.data) && jsonVentas.status === 'success' && Array.isArray(jsonVentas.data)) {
            const ventasPorViaje = new Map(jsonVentas.data.map(v => [Number(v.trip_id), v]));
            setTrips(json.data.map(t => {
                const venta = ventasPorViaje.get(Number(t.trip_id));
                return { ...t, total_rate: venta?.total_tarifa, etapas: venta?.stages || [] };
            }));
        } else {
             setTrips([]);
             Swal.fire('Error de API', 'No se pudieron cargar los datos financieros.', 'error');
        }

    } catch (error) {
        console.error('Error cargando datos de margen:', error);
        Swal.fire('Error de Conexión', 'Fallo al comunicarse con el servidor.', 'error');
        setTrips([]);
    } finally {
        setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMarginData(); }, [fetchMarginData]);

  const viajesDeLaPestana = useMemo(
    () => calculatedTrips.filter(t => (tabValue === 1 ? t.isCompleted : !t.isCompleted)),
    [calculatedTrips, tabValue]
  );

  const opcionesEstado = useMemo(() => opcionesUnicas(viajesDeLaPestana, 'estadoGoingUp'), [viajesDeLaPestana]);
  const opcionesBroker = useMemo(() => opcionesUnicas(viajesDeLaPestana, 'brokerGoingUp'), [viajesDeLaPestana]);

  const filtered = useMemo(() => {
    let result = viajesDeLaPestana;

    const q = search.trim().toLowerCase();
    if (q) {
        result = result.filter(t => (t.trip_number || '').toLowerCase().includes(q));
    }
    if (filtroEstado) result = result.filter(t => t.estadoGoingUp === filtroEstado);
    if (filtroBroker) result = result.filter(t => t.brokerGoingUp === filtroBroker);

    return ordenarViajes(result, orden, enMillas);
  }, [viajesDeLaPestana, search, filtroEstado, filtroBroker, orden, enMillas]);

  const hayFiltros = Boolean(search.trim() || filtroEstado || filtroBroker || orden.campo);

  const limpiarFiltros = () => {
    setSearch('');
    setFiltroEstado(null);
    setFiltroBroker(null);
    setOrden(SIN_ORDEN);
    setPage(0);
  };

  const cambiarOrden = (campo) => { setOrden(o => siguienteOrden(o, campo)); setPage(0); };

  const pageTrips = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handlePageChange = (e, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); };

  if (loading) {
      return (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', p: 3 }}>
              <CircularProgress />
              <Typography ml={2}>Calculando márgenes de viajes...</Typography>
          </Box>
      );
  }

  const sufijo = enMillas ? ' / mi' : '';

  const encabezadoMonto = (campo, titulo, extraSx = {}) => (
    <TableCell sx={{ fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap', ...extraSx }} sortDirection={orden.campo === campo ? orden.dir : false}>
      <TableSortLabel
        active={orden.campo === campo}
        direction={orden.campo === campo ? orden.dir : 'desc'}
        onClick={() => cambiarOrden(campo)}
      >
        {titulo}{sufijo}
      </TableSortLabel>
    </TableCell>
  );

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" component="h1" fontWeight={700} gutterBottom sx={{ mb: 1 }}>
        Reporte de Margen de Utilidad
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs
            value={tabValue}
            onChange={(e, newValue) => { setTabValue(newValue); setFiltroEstado(null); setFiltroBroker(null); setPage(0); }}
            textColor="primary"
            indicatorColor="primary"
        >
            <Tab label="Pendientes" sx={{ fontWeight: 600, textTransform: 'none', fontSize: '1rem' }} />
            <Tab label="Completados" sx={{ fontWeight: 600, textTransform: 'none', fontSize: '1rem' }} />
        </Tabs>
      </Box>

      <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: 'wrap', rowGap: 2 }} alignItems="center">
        <TextField
          size="small"
          label="Buscar Trip number"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          sx={{ width: 240 }}
        />
        <Autocomplete
          size="small"
          options={opcionesEstado}
          value={filtroEstado}
          onChange={(e, v) => { setFiltroEstado(v); setPage(0); }}
          renderInput={(params) => <TextField {...params} label="Estado (Going Up)" />}
          sx={{ width: 190 }}
        />
        <Autocomplete
          size="small"
          options={opcionesBroker}
          value={filtroBroker}
          onChange={(e, v) => { setFiltroBroker(v); setPage(0); }}
          renderInput={(params) => <TextField {...params} label="Broker (Going Up)" />}
          sx={{ width: 260 }}
        />
        <Button
          variant="text"
          size="small"
          startIcon={<FilterAltOffOutlinedIcon />}
          onClick={limpiarFiltros}
          disabled={!hayFiltros}
          sx={{ textTransform: 'none', fontWeight: 600 }}
        >
          Limpiar filtros
        </Button>
        <Tooltip title="Divide Total Tarifa, Diesel, Pago Driver y Margen entre las millas prácticas totales del viaje">
          <FormControlLabel
            control={<Switch size="small" checked={enMillas} onChange={(e) => setEnMillas(e.target.checked)} />}
            label={<Typography variant="body2" fontWeight={600}>{enMillas ? 'Por milla' : 'Totales'}</Typography>}
          />
        </Tooltip>
        <Button variant="contained" onClick={fetchMarginData} size="small">Refrescar Datos</Button>
        <Button
          variant="outlined"
          size="small"
          startIcon={<InsertChartOutlinedIcon />}
          endIcon={showCharts ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          onClick={() => setShowCharts(p => !p)}
          sx={{ bgcolor: 'white', borderColor: '#cbd5e1', color: '#334155', fontWeight: 600, textTransform: 'none' }}
        >
          Gráficas de Margen
        </Button>
      </Stack>

      <Collapse in={showCharts}>
        <Paper sx={{ p: 3, borderRadius: 2, border: '1px solid #e2e8f0', mb: 3 }} elevation={0}>
          <MargenCharts trips={calculatedTrips} loading={loading} />
        </Paper>
      </Collapse>

      <Paper elevation={1}>
        <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
          <Table stickyHeader size="small" sx={{ minWidth: 1100 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Trip #</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Broker (Going Up)</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Estado (Going Up)</TableCell>
                <TableCell sx={{ fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap' }}>Millas prácticas</TableCell>
                {encabezadoMonto('total_rate', 'Total Tarifa')}
                {encabezadoMonto('diesel', 'Costo Diesel')}
                {encabezadoMonto('driver_pay', 'Pago Driver')}
                <TableCell sx={{ fontWeight: 600, textAlign: 'center' }}>Estatus</TableCell>
                {encabezadoMonto('totalMargin', 'Margen Total (USD)', { fontWeight: 700, bgcolor: '#f0f0f0' })}
              </TableRow>
            </TableHead>

            <TableBody>
              {pageTrips.map((t) => (
                <MargenRow
                    key={t.trip_id}
                    trip={t}
                    enMillas={enMillas}
                />
              ))}
              {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} align="center">
                      <Typography color="text.secondary" sx={{ py: 3 }}>
                        No hay viajes que mostrar en esta pestaña.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[10, 25, 50]}
          component="div"
          count={filtered.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Filas por página:"
        />
      </Paper>
    </Box>
  );
};

export default MargenScreen;
