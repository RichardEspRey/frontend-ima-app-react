import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  Box,
  Typography,
  Stack,
  Button,
  Collapse,
  TableSortLabel,
  Autocomplete,
  Switch,
  FormControlLabel,
  Tooltip,
} from '../../shared/ui/piezas';
import {
  InsertChartOutlined as InsertChartOutlinedIcon,
  ExpandLess as ExpandLessIcon,
  ExpandMore as ExpandMoreIcon,
  FilterAltOffOutlined as FilterAltOffOutlinedIcon,
} from '../../shared/ui/iconos';

import { MargenRow } from '../../components/MargenRow'; 
import { COLOR } from '../../shared/ui/tokens';
import { PantallaEsqueleto, Pestanas, Paginacion, notify } from '../../shared/ui';
import {
  useViajesFinanzas, datosGoingUp, millasPracticasTotales, ordenarViajes, siguienteOrden, opcionesUnicas,
} from '../../entities/finance';
import { GraficasMargen } from '../../features/margen';

const apiHost = import.meta.env.VITE_API_HOST;

const SIN_ORDEN = { campo: null, dir: 'desc' };

/**
 * Margen por viaje: lo que se cobró contra lo que costó.
 *
 * @returns {object} La pantalla.
 */
const MargenPage = () => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25); 
  
  const [tabValue, setTabValue] = useState(0); 
  const [graficasAbiertas, setGraficasAbiertas] = useState(false);

  const [filtroEstado, setFiltroEstado] = useState(null);
  const [filtroBroker, setFiltroBroker] = useState(null);
  const [orden, setOrden] = useState(SIN_ORDEN);
  const [enMillas, setEnMillas] = useState(false);

  const ventas = useViajesFinanzas();

  const ventaPorViaje = useMemo(
    () => new Map((ventas.data ?? []).map(v => [Number(v.trip_id), v])),
    [ventas.data]
  );

  useEffect(() => {
    if (ventas.isError) notify.error('No se pudo cargar el Total Rate de Ventas.', 'No se pudo consultar la información');
  }, [ventas.isError]);

  const calculatedTrips = useMemo(() => {
    return trips.map(t => {
      const driverPay = Number(t.driver_subtotal || 0); 
      
      const venta = ventaPorViaje.get(Number(t.trip_id));
      const etapas = venta?.stages ?? [];
      const totalTarifa = Number(venta?.total_tarifa ?? 0);

      const totalDiesel = Number(t.diesel || 0);
      
      const totalCost = totalDiesel + driverPay; 
      const totalMargin = totalTarifa - totalCost;

      const isDieselOk = Number(t.diesel_alerts || 0) === 0;
      const isDriverPaid = Number(t.driver_payment_status || 0) === 1;

      const isCompleted = isDieselOk && isDriverPaid;

      const goingUp = datosGoingUp(etapas);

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
        millasPracticas: millasPracticasTotales(etapas),
      };
    });
  }, [trips, ventaPorViaje]);

  const fetchMarginData = useCallback(async () => {
    setLoading(true);
    try {
        const fd = new FormData();
        fd.append('op', 'residuo_trip'); 
        
        const res = await fetch(`${apiHost}/trips.php`, { method: 'POST', body: fd }); 
        const json = await res.json();
        
        if (json.status === 'success' && Array.isArray(json.data)) {
            setTrips(json.data); 
        } else {
             setTrips([]); 
             notify.error('No se pudieron cargar los datos financieros.', 'No se pudo consultar la información');
        }

    } catch (error) {
        console.error('Error cargando datos de margen:', error);
        notify.error('No se pudo conectar con el servidor.', 'No se pudo conectar con el servidor');
        setTrips([]);
    } finally {
        setLoading(false);
    }
  }, [apiHost]);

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
  
  if (loading || ventas.isLoading) {
      return (
          <Box sx={{ p: 3 }}>
              <PantallaEsqueleto columnas={9} />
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
      <Typography variant="h4" component="h1" fontWeight={600} gutterBottom sx={{ mb: 1 }}>
        Margen de utilidad
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Pestanas
            valor={tabValue}
            onChange={(valor) => { setTabValue(valor); setFiltroEstado(null); setFiltroBroker(null); setPage(0); }}
            pestanas={[{ etiqueta: 'Pendientes' }, { etiqueta: 'Completados' }]}
        />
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
        <Button variant="contained" onClick={() => { fetchMarginData(); ventas.refetch(); }} size="small">Refrescar datos</Button>
        <Button
          variant="outlined"
          size="small"
          startIcon={<InsertChartOutlinedIcon />}
          endIcon={graficasAbiertas ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          onClick={() => setGraficasAbiertas((abiertas) => !abiertas)}
          sx={{ bgcolor: 'var(--surface)', borderColor: COLOR.BORDE_FUERTE, color: COLOR.TEXTO, fontWeight: 600, textTransform: 'none' }}
        >
          Gráficas de margen
        </Button>
      </Stack>

      <Collapse in={graficasAbiertas}>
        <Paper sx={{ p: 3, borderRadius: 2, border: `1px solid ${COLOR.BORDE}`, mb: 3 }} elevation={0}>
          <GraficasMargen viajes={calculatedTrips} />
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
                {encabezadoMonto('totalMargin', 'Margen total (USD)', { fontWeight: 600, bgcolor: COLOR.RELLENO })}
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
                        No hay viajes en esta pestaña.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
            </TableBody>
          </Table>
        </TableContainer>

        <Paginacion
          pagina={page}
          porPagina={rowsPerPage}
          total={filtered.length}
          onPagina={setPage}
          onPorPagina={(cuantas) => { setRowsPerPage(cuantas); setPage(0); }}
          tamanos={[10, 25, 50]}
        />
      </Paper>
    </Box>
  );
};

export default MargenPage;