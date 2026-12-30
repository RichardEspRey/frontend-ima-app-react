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

import { MargenRow } from '../../features/margen/ui/MargenRow'; 
import { COLOR } from '../../shared/ui/tokens';
import { AvisoCarga, SIN_DATOS, PantallaEsqueleto, Pestanas, Paginacion, usePaginacion, } from '../../shared/ui';
import {
  useViajesFinanzas, obtenerCostosDeViajes, datosGoingUp, millasPracticasTotales, ordenarViajes, siguienteOrden, opcionesUnicas,
} from '../../entities/finance';
import { GraficasMargen } from '../../features/margen';

const SIN_ORDEN = { campo: null, dir: 'desc' };

/**
 * Margen por viaje: lo que se cobró contra lo que costó.
 *
 * @returns {object} La pantalla.
 */
const MargenPage = () => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(null);
  const [search, setSearch] = useState('');
  
  const [tabValue, setTabValue] = useState(0); 
  const [graficasAbiertas, setGraficasAbiertas] = useState(false);

  const [filtroEstado, setFiltroEstado] = useState(null);
  const [filtroBroker, setFiltroBroker] = useState(null);
  const [filtroCamion, setFiltroCamion] = useState(null);
  const [orden, setOrden] = useState(SIN_ORDEN);
  const [enMillas, setEnMillas] = useState(false);

  const ventas = useViajesFinanzas();

  const ventaPorViaje = useMemo(
    () => new Map((ventas.data ?? []).map(v => [Number(v.trip_id), v])),
    [ventas.data]
  );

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
        camion: String(t.camion ?? ''),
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
        setTrips(await obtenerCostosDeViajes());
        setFallo(null);
    } catch (error) {
        console.error('Error cargando datos de margen:', error);
        setFallo(error);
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
  const opcionesCamion = useMemo(() => opcionesUnicas(viajesDeLaPestana, 'camion'), [viajesDeLaPestana]);

  const filtered = useMemo(() => {
    let result = viajesDeLaPestana;

    const q = search.trim().toLowerCase();
    if (q) {
        result = result.filter(t => (t.trip_number || '').toLowerCase().includes(q));
    }
    if (filtroEstado) result = result.filter(t => t.estadoGoingUp === filtroEstado);
    if (filtroBroker) result = result.filter(t => t.brokerGoingUp === filtroBroker);
    if (filtroCamion) result = result.filter(t => t.camion === filtroCamion);

    return ordenarViajes(result, orden, enMillas);
  }, [viajesDeLaPestana, search, filtroEstado, filtroBroker, filtroCamion, orden, enMillas]);

  const hayFiltros = Boolean(search.trim() || filtroEstado || filtroBroker || filtroCamion || orden.campo);

  const limpiarFiltros = () => {
    setSearch('');
    setFiltroEstado(null);
    setFiltroBroker(null);
    setFiltroCamion(null);
    setOrden(SIN_ORDEN);
    setPage(0);
  };

  const cambiarOrden = (campo) => { setOrden(o => siguienteOrden(o, campo)); setPage(0); };

  const { visibles: pageTrips, irAPagina: setPage, props: propsPaginacion } = usePaginacion(filtered, { porPagina: 25 });
  
  if (loading || ventas.isLoading) {
      return (
          <PantallaEsqueleto columnas={10} />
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
    <Box>
      <Typography variant="h4" component="h1" fontWeight={600} gutterBottom sx={{ mb: 1 }}>
        Margen de utilidad
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Pestanas
            valor={tabValue}
            onChange={(valor) => { setTabValue(valor); setFiltroEstado(null); setFiltroBroker(null); setFiltroCamion(null); setPage(0); }}
            pestanas={[{ etiqueta: 'Pendientes' }, { etiqueta: 'Completados' }]}
        />
      </Box>

      <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: 'wrap', rowGap: 2 }} alignItems="center">
        <TextField
          size="small"
          label="Trip Number"
          placeholder="Ej. 1041"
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
        <Autocomplete
          size="small"
          options={opcionesCamion}
          value={filtroCamion}
          onChange={(e, v) => { setFiltroCamion(v); setPage(0); }}
          renderInput={(params) => <TextField {...params} label="Camión" />}
          sx={{ width: 140 }}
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
          aria-expanded={graficasAbiertas}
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

      <AvisoCarga error={fallo} que="los costos de los viajes" hayDatos={trips.length > 0} onReintentar={fetchMarginData} />
      <AvisoCarga error={ventas.error} que="las tarifas de Ventas, así que el margen no es confiable" onReintentar={ventas.refetch} />

      <Paper elevation={1}>
        <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
          <Table stickyHeader size="small" sx={{ minWidth: 1100 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Trip #</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Camión</TableCell>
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
                    <TableCell colSpan={10} align="center"> 
                      <Typography color="text.secondary" sx={{ py: 3 }}>
                        {fallo && trips.length === 0 ? SIN_DATOS : 'No hay viajes en esta pestaña.'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
            </TableBody>
          </Table>
        </TableContainer>

        <Paginacion {...propsPaginacion} tamanos={[10, 25, 50]} />
      </Paper>
    </Box>
  );
};

export default MargenPage;