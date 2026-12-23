import React, { useEffect, useMemo, useState, useCallback } from 'react';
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
  Button,
  Stack,
  MenuItem,
  Grid,
  Autocomplete,
  TableFooter,
} from '../../shared/ui/piezas';
import {
  Save as SaveIcon,
  FilterList as FilterListIcon,
  AccessTime as AccessTimeIcon,
  CheckCircle as CheckCircleIcon,
  Search as SearchIcon,
  Receipt as ReceiptIcon,
  Business as BusinessIcon,
} from '../../shared/ui/iconos';

import { TripFinanceRow } from '../../features/ventas/ui/TripFinanceRow';
import { AlertSummaryCards } from '../../features/ventas/ui/AlertSummaryCards';
import {
  getTripStatusSummary,
  validateStage,
  buildPayloadItem,
  collectDirtyStages,
  money,
  recortarViaje,
  totalesDeVentas,
  pideFechaDePago,
  fechaPagoFinalLocal,
  tieneEstatus,
  obtenerCompaniasVentas,
  obtenerFilasVentas,
  registrarCobrosEtapas,
  STATUS_OPTIONS,
} from '../../entities/finance';
import { DialogoFechaDePago } from '../../features/fecha-de-pago';
import { COLOR } from '../../shared/ui/tokens';
import { AvisoCarga, SIN_DATOS, FilasEsqueleto, Pestanas, TABLE_CONTAINER_SX, HEADER_ROW_SX, HEADER_CELL_SX, Paginacion, useAvisoSinGuardar, usePaginacion, notify } from '../../shared/ui';
import { coincideViaje } from '../../entities/trip';
import { avisarFallo } from '../../shared/ui'
import { mensajeDeError } from '../../shared/api'
import { contar } from '../../shared/lib/plural'

const STATUS_PAID = 3;

const BARRA_SX = {
  position: 'sticky', top: { xs: -20, lg: -24 }, zIndex: 20, mx: -1, px: 1, py: 1.5,
  bgcolor: 'var(--bg)', borderBottom: '1px solid transparent',
};

/**
 * Cobranza de viajes: qué se facturó, qué se cobró y qué falta.
 *
 * @returns {object} La pantalla.
 */
const FinanzasPage = () => {
  const [trips, setTrips] = useState([]);
  const [fallo, setFallo] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [search, setSearch] = useState('');
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All'); 
  const [companySearch, setCompanySearch] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [companiesList, setCompaniesList] = useState([]);
  
  const [openMap, setOpenMap] = useState({});
  const [saving, setSaving] = useState(false);
  const [porPagar, setPorPagar] = useState(null);

  const [tabValue, setTabValue] = useState(0);

  const fetchCompanies = useCallback(async () => {
    try {
        setCompaniesList(await obtenerCompaniasVentas());
    } catch (e) { avisarFallo('No se pudieron cargar las compañías', e) }
  }, []);

  const fetchFinanzas = useCallback(async () => {
    setLoading(true);
    try {
      const filas = await obtenerFilasVentas();
        const norm = filas.map(t => {
            const stages = Array.isArray(t.stages) ? t.stages
            .filter(s => String(s.stageType ?? '').toLowerCase() !== 'emptymileage')
            .map(s => ({
              trip_stage_id: Number(s.trip_stage_id),
              trip_id: Number(t.trip_id),
              stage_number: Number(s.stage_number ?? 0),
              origin: s.origin ?? '',
              destination: s.destination ?? '',
              rate_tarifa: s.rate_tarifa != null ? Number(s.rate_tarifa) : null,
              payment_method: (s.metodo_pago ?? '').trim(),
              paid_rate: s.tarifa_pagada != null ? String(Number(String(s.tarifa_pagada).replace(',', '.'))) : '',
              status: s.status != null ? Number(s.status) : 0, 
              status_original: s.status != null ? Number(s.status) : 0,
              invoice_number: s.invoice_number ?? '',
              moneda: s.moneda ?? 'USD', 
              company_name: s.company_name ?? '',
              fecha_inicio_cobro: s.fecha_inicio_cobro, 
              fecha_pago_final: s.fecha_pago_final,
              _dirty: false, 
            })) : [];

            const summary = getTripStatusSummary(stages);
            return {
              trip_id: Number(t.trip_id),
              trip_number: t.trip_number ?? '',
              stages_count: Number(t.stages_count ?? 0),
              total_tarifa: Number(t.total_tarifa ?? 0),
              total_pagada: Number(t.total_pagada ?? 0),
              status_trip: summary.value,
              status_label: summary.label,
              stages: stages,
            };
        });
        setTrips(norm);
        setFallo(null);
    } catch (e) {
      console.error('No se pudieron cargar las ventas:', e);
      setFallo(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { 
    fetchFinanzas(); 
    fetchCompanies();
  }, [fetchFinanzas, fetchCompanies]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    setPage(0);
  };

  const filteredAndSorted = useMemo(() => {
    let result = [...trips];

    if (tabValue === 0) {
        result = result.filter(t => t.status_trip !== STATUS_PAID);
    } else {
        result = result.filter(t => t.status_trip === STATUS_PAID);
    }

    if (search.trim()) {
      result = result.filter(t => coincideViaje(t.trip_number, search));
    }

    result = result
      .map(t => recortarViaje(t, { compania: companySearch, invoice: invoiceSearch, desde: fechaDesde, hasta: fechaHasta }))
      .filter(Boolean);

    if (statusFilter !== 'All') {
      result = result.filter(t => tieneEstatus(t, statusFilter));
    }

    result.sort((a, b) => {
      const statusA = a.status_trip ?? 0;
      const statusB = b.status_trip ?? 0;
      return statusA - statusB; 
    });

    return result;
  }, [trips, search, invoiceSearch, companySearch, fechaDesde, fechaHasta, statusFilter, tabValue]);

  const { visibles: pageTrips, irAPagina: setPage, props: propsPaginacion } = usePaginacion(filteredAndSorted, { porPagina: 10 });
  const hayFiltros = Boolean(search.trim() || invoiceSearch.trim() || (companySearch || '').trim() || fechaDesde || fechaHasta || statusFilter !== 'All');
  const totales = useMemo(() => totalesDeVentas(filteredAndSorted), [filteredAndSorted]);
  const dirtyCount = useMemo(() => collectDirtyStages(trips).length, [trips]);

  useAvisoSinGuardar(dirtyCount);

  const globalAlertCounts = useMemo(() => {
      const totals = { 0: { count: 0, totalAmount: 0 }, 1: { count: 0, totalAmount: 0 }, 2: { count: 0, totalAmount: 0 } };
      trips.forEach(trip => {
          trip.stages.forEach(s => {
              const st = Number(s.status);
              if (totals[st]) {
                  totals[st].count++;
                  totals[st].totalAmount += Number(s.rate_tarifa || 0);
              }
          });
      });
      return totals;
  }, [trips]);

  const toggleOpen = (trip_id) => setOpenMap(prev => ({ ...prev, [trip_id]: !prev[trip_id] }));

  const actualizarEtapa = (trip_id, trip_stage_id, cambios) => {
    setTrips(prev => prev.map(t => {
      if (t.trip_id !== trip_id) return t;
      return {
        ...t,
        stages: t.stages.map(s => s.trip_stage_id === trip_stage_id ? { ...s, ...cambios, _dirty: true } : s),
      };
    }));
  };

  const handleStageFieldChange = (trip_id, trip_stage_id, field, value) => {
    if (field !== 'status') return actualizarEtapa(trip_id, trip_stage_id, { [field]: value });
    const etapa = trips.find(t => t.trip_id === trip_id)?.stages.find(s => s.trip_stage_id === trip_stage_id);
    if (etapa && pideFechaDePago(etapa, value)) return setPorPagar({ trip_id, etapa, status: value });
    actualizarEtapa(trip_id, trip_stage_id, { status: value, fecha_pago: undefined });
  };

  const confirmarFechaDePago = (fecha) => {
    const { trip_id, etapa, status } = porPagar;
    actualizarEtapa(trip_id, etapa.trip_stage_id, { status, fecha_pago: fecha, fecha_pago_final: fechaPagoFinalLocal(fecha, etapa) });
    setPorPagar(null);
  };

  const saveAll = async () => {
    const dirty = collectDirtyStages(trips);
    if (dirty.length === 0) return notify.aviso('Sin cambios');

    const invalids = dirty.filter(({ stage }) => validateStage(stage).length > 0)
                          .map(({ stage }) => ({ stage, errs: validateStage(stage) }));

    if (invalids.length) {
      const lista = invalids.slice(0, 10).map(i => `ID ${i.stage.trip_stage_id}: ${i.errs.join(', ')}`);
      return notify.conDetalle({ lista }, 'Revisa los datos', 'warning');
    }

    const confirmado = await notify.confirmar({
      titulo: 'Confirmar guardado',
      mensaje: `Por guardar: ${contar(dirty.length, 'cambio')}.`,
      confirmar: 'Guardar',
      peligroso: false,
    });
    if (!confirmado) return;

    setSaving(true);
    notify.cargando();

    try {
      await registrarCobrosEtapas(dirty.map(({ stage }) => buildPayloadItem(stage)));
      notify.exito(`Se guardaron ${contar(dirty.length, 'cambio')}`);
      setTrips((prev) => prev.map((t) => ({
        ...t,
        stages: t.stages.map((s) => (s._dirty ? { ...s, _dirty: false, status_original: Number(s.status) } : s)),
      })));
      await fetchFinanzas();
    } catch (e) {
      notify.error(mensajeDeError(e, 'No se pudo conectar con el servidor'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Stack
        direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}
        sx={{ ...BARRA_SX, ...(dirtyCount > 0 && { borderBottomColor: 'var(--line)' }) }}
      >
        <h1 className="text-2xl font-semibold tracking-[-0.015em] text-fg">Administrador de finanzas</h1>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          {dirtyCount > 0 && <Typography variant="body2" color="var(--fg-muted)">{contar(dirtyCount, 'cambio')} sin guardar</Typography>}
          <Button variant="contained" startIcon={<SaveIcon />} disabled={saving || !dirtyCount} onClick={saveAll}>
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </Stack>
      </Stack>

      <Pestanas
        valor={tabValue}
        onChange={(valor) => handleTabChange(null, valor)}
        pestanas={[
          { etiqueta: 'Pendientes de cobrar', icono: <AccessTimeIcon fontSize="small" /> },
          { etiqueta: 'Pagados / histórico', icono: <CheckCircleIcon fontSize="small" /> },
        ]}
        sx={{ mb: 4 }}
      />

      <AvisoCarga error={fallo} que="las ventas" hayDatos={trips.length > 0} onReintentar={fetchFinanzas} />

      {!loading && tabValue === 0 && !(fallo && trips.length === 0) && (
        <Box sx={{ mb: 4 }}>
             <Typography variant="subtitle2" textTransform="uppercase" fontWeight={600} color="text.secondary" mb={2}>
                Resumen de pendientes
             </Typography>
             <AlertSummaryCards globalCounts={globalAlertCounts} />
        </Box>
      )}

      <Paper elevation={0} sx={{ p: 2, mb: 3, bgcolor: COLOR.LIENZO, borderRadius: 2, border: `1px solid ${COLOR.BORDE}` }}>
        <Grid container spacing={2} alignItems="center">
            
            <Grid size={{ xs: 12, sm: 6, md: 4, xl: 2 }}>
                <TextField 
                    fullWidth
                    size="small" 
                    label="Buscar Trip #"
                    placeholder="Ej. 001"
                    value={search} 
                    onChange={(e) => { setSearch(e.target.value); setPage(0); }} 
                    InputProps={{
                        startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
                        sx: { bgcolor: 'var(--surface)' }
                    }}
                />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4, xl: 2 }}>
                <TextField 
                    fullWidth
                    size="small" 
                    label="Buscar invoice"
                    placeholder="Ej. INV-2023" 
                    value={invoiceSearch} 
                    onChange={(e) => { setInvoiceSearch(e.target.value); setPage(0); }} 
                    InputProps={{
                        startAdornment: <ReceiptIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
                        sx: { bgcolor: 'var(--surface)' }
                    }}
                />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4, xl: 2 }}>
                <Autocomplete
                    fullWidth
                    options={companiesList}
                    getOptionLabel={(option) => option.nombre_compania || ''}
                    onChange={(event, newValue) => {
                        setCompanySearch(newValue ? newValue.nombre_compania : '');
                        setPage(0);
                    }}
                    renderInput={(params) => (
                        <TextField 
                            {...params} 
                            label="Buscar compañía" 
                            placeholder="Seleccionar…" 
                            size="small"
                            sx={{ bgcolor: 'var(--surface)' }}
                            InputProps={{
                                ...params.InputProps,
                                startAdornment: (
                                    <>
                                        <BusinessIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                                        {params.InputProps.startAdornment}
                                    </>
                                )
                            }}
                        />
                    )}
                    noOptionsText="No se encontraron compañías"
                />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4, xl: 2 }}>
                <TextField
                    select
                    fullWidth
                    size="small"
                    label="Filtrar por estatus"
                    value={statusFilter}
                    onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
                    InputProps={{
                        startAdornment: <FilterListIcon fontSize="small" sx={{ mr: 1, color: 'action.active' }} />,
                        sx: { bgcolor: 'var(--surface)' }
                    }}
                >
                    <MenuItem value="All">Todos los estatus</MenuItem>
                    {STATUS_OPTIONS.filter((opt) => opt.value !== null).map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: opt.color }} />
                                {opt.label}
                            </Box>
                        </MenuItem>
                    ))}
                </TextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4, xl: 2 }}>
                <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Finalizado desde"
                    value={fechaDesde}
                    onChange={(e) => { setFechaDesde(e.target.value); setPage(0); }}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: fechaHasta || undefined } }}
                    sx={{ bgcolor: COLOR.BLANCO }}
                />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4, xl: 2 }}>
                <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Finalizado hasta"
                    value={fechaHasta}
                    onChange={(e) => { setFechaHasta(e.target.value); setPage(0); }}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: fechaDesde || undefined } }}
                    sx={{ bgcolor: COLOR.BLANCO }}
                />
            </Grid>

            {fechaDesde || fechaHasta ? (
                <Grid size={{ xs: 12, sm: 6, md: 4, xl: 2 }}>
                    <Button
                        size="small"
                        onClick={() => { setFechaDesde(''); setFechaHasta(''); setPage(0); }}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                        Quitar fechas
                    </Button>
                </Grid>
            ) : null}
        </Grid>
      </Paper>

      <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell width={50} sx={HEADER_CELL_SX} />
              <TableCell sx={HEADER_CELL_SX}>Trip #</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Etapas</TableCell>
              <TableCell align="right" sx={HEADER_CELL_SX}>Tarifa total</TableCell>
              <TableCell align="right" sx={HEADER_CELL_SX}>Total pagado</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, whiteSpace: 'nowrap' }}>Finalización</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Estatus general</TableCell>
              <TableCell align="center" sx={HEADER_CELL_SX}>Alertas</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <FilasEsqueleto columnas={8} />
            ) : pageTrips.length === 0 ? (
              <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary" variant="body1">
                        {fallo && trips.length === 0 ? SIN_DATOS : tabValue === 0 
                            ? "No hay viajes pendientes de cobrar." 
                            : "No se encontraron viajes en el histórico."}
                    </Typography>
                  </TableCell>
              </TableRow>
            ) : (
              pageTrips.map((t) => (
                <TripFinanceRow 
                  key={t.trip_id} 
                  trip={t} 
                  isOpen={!!openMap[t.trip_id]} 
                  onToggle={toggleOpen} 
                  onStageChange={handleStageFieldChange} 
                />
              ))
            )}
          </TableBody>

          {hayFiltros && !loading && filteredAndSorted.length > 0 ? (
            <TableFooter>
              <TableRow sx={{ bgcolor: COLOR.LIENZO, '& td': { borderTop: `2px solid ${COLOR.BORDE}`, borderBottom: 'none' } }}>
                <TableCell colSpan={3} sx={{ py: 1.75 }}>
                  <Typography variant="caption" sx={{ display: 'block', fontWeight: 600, color: COLOR.APAGADO }}>
                    Total filtrado
                  </Typography>
                  <Typography variant="body2" color={COLOR.APAGADO}>
                    {contar(totales.viajes, 'viaje')} · {contar(totales.etapas, 'etapa')}
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ py: 1.75 }}>
                  <Typography variant="body2" fontWeight={650} color={COLOR.TINTA}>{money(totales.tarifa)}</Typography>
                </TableCell>
                <TableCell align="right" sx={{ py: 1.75 }}>
                  <Typography variant="body2" fontWeight={650} color={COLOR.TINTA}>{money(totales.pagada)}</Typography>
                </TableCell>
                <TableCell colSpan={3} />
              </TableRow>
            </TableFooter>
          ) : null}
        </Table>
      </TableContainer>

      <Paginacion {...propsPaginacion} tamanos={[10, 25, 50]} />
      <DialogoFechaDePago etapa={porPagar?.etapa ?? null} onConfirmar={confirmarFechaDePago} onCancelar={() => setPorPagar(null)} />
    </Box>
  );
};

export default FinanzasPage;