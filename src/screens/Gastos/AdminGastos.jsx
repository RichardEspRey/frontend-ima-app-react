import { useEffect, useMemo, useState } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Button, TablePagination, TextField, Stack, FormControl, InputLabel, Select, MenuItem,
  Typography, Box, Collapse, ToggleButton, ToggleButtonGroup,
  Grid, Divider, InputAdornment, Tooltip, IconButton, TableSortLabel, TableFooter, Tabs, Tab
} from '@/components/ui/piezas';
import { FilasCargando } from '@/components/ui/cargando';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Add as AddIcon, InsertChartOutlined as InsertChartOutlinedIcon, ExpandLess as ExpandLessIcon,
  ExpandMore as ExpandMoreIcon, FilterList as FilterListIcon, Search as SearchIcon,
  PublicOutlined as PublicOutlinedIcon, SellOutlined as SellOutlinedIcon,
  CategoryOutlined as CategoryOutlinedIcon, AccountTreeOutlined as AccountTreeOutlinedIcon,
  NotesOutlined as NotesOutlinedIcon, Refresh as RefreshIcon,
} from '../../components/ui/iconos';

// Componentes
import { Badge } from '../../components/ui/badge';
import GastoRow from '../../components/GastoRow';
import ExpenseModal from './ExpenseModal';
import { ExpenseTypeChart } from '../../components/Gastos/ExpenseTypeChart';
import useFetchExchangeRate from '../../hooks/useFetchExchangeRate';
import { ordenarGastos, siguienteOrden } from '../../utils/ordenarGastos';
import { normalizarTexto } from '../../utils/texto';
import { totalUSD, totalMXN } from '../../utils/gastosValores';
import { useGastosFiltrosStore } from '../../store/useGastosFiltrosStore';
import { useAuthStore } from '../../store/useAuthStore';
import useFetchExpenseTypes from '../../hooks/expense_hooks/useFetchExpenseTypes';
import useFetchCategories from '../../hooks/expense_hooks/useFetchCategories';
import useFetchSubcategories from '../../hooks/expense_hooks/useFetchSubcategories';
import { SECTION_LABEL_SX, HEADER_ROW_SX, HEADER_CELL_SX, DARK_BTN_SX, money, moneyMXN } from './estilosGastos';
import BotonActualizar from '../../components/BotonActualizar';
import SolicitarEliminacionDialog from '../../components/Gastos/SolicitarEliminacionDialog';
import SolicitudesEliminacion from '../../components/Gastos/SolicitudesEliminacion';
import CrearOrdenDeGastoDialog from '../../components/Gastos/CrearOrdenDeGastoDialog';
import { obtenerOrdenesDeGastos } from '../../services/mantenimiento';
import { esGastoDeMantenimiento } from '../../utils/ordenDesdeGasto';
import { obtenerIdsConSolicitud } from '../../services/solicitudesGastos';
import { PESTANA_SOLICITUDES, puedeEliminarGastos } from '../../utils/solicitudesGastos';
import { TABS_WRAPPER_SX, TAB_SX } from '../../styles/estilosTabla';
import HistorialDialog from '../../components/HistorialDialog';
import { ENTIDAD_HISTORIAL, PERMISO_HISTORIAL } from '../../utils/historial';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { useListaGuardada } from '@/hooks/useListaGuardada';
import { empezarConsulta, esReciente, listaRecordada, recordarLista } from '../../utils/listasGuardadas';

const apiHost = import.meta.env.VITE_API_HOST;
const CLAVE_TASA = 'tasa-usd-mxn';
const SIN_GASTOS = [];
const SIN_SOLICITUDES = new Set();
const SIN_LIGAS = { disponible: false, ordenes: new Map() };

const pedirGastos = async () => {
  const fd = new FormData();
  fd.append('op', 'getAllGastos');
  const res = await fetch(`${apiHost}/save_expense.php`, { method: 'POST', body: fd });
  const json = await res.json();
  if (json.status !== 'success' || !Array.isArray(json.data)) throw new Error(json.message || 'No se pudieron cargar los gastos.');
  return json.data;
};

const pedirLigas = async () => {
  const ligas = await obtenerOrdenesDeGastos();
  if (!ligas.disponible) throw new Error('Las órdenes de los gastos no están disponibles.');
  return ligas;
};


const TOOLTIP_SIGUIENTE = { asc: 'Ordenar descendente', desc: 'Quitar orden' };

const CeldaOrdenable = ({ campo, label, orden, onOrdenar, align = 'left' }) => {
  const activa = orden.campo === campo;
  const siguiente = activa ? TOOLTIP_SIGUIENTE[orden.dir] : 'Ordenar ascendente';
  return (
    <TableCell
      sx={{ ...HEADER_CELL_SX, textAlign: align }}
      sortDirection={activa ? orden.dir : false}
    >
      <Tooltip title={siguiente} enterDelay={600}>
        <TableSortLabel
          active={activa}
          direction={activa ? orden.dir : 'asc'}
          onClick={() => onOrdenar(campo)}
          sx={{
            color: 'inherit !important',
            whiteSpace: 'nowrap',
            '& .ImaTableSortLabel-icon': {
              color: 'var(--fg-subtle) !important',
              width: 0,
              mx: 0,
              overflow: 'hidden',
            },
            '&.Ima-active .ImaTableSortLabel-icon': { width: 18, ml: '4px' },
          }}
        >
          {label}
        </TableSortLabel>
      </Tooltip>
    </TableCell>
  );
};

const AdminGastos = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, userPermissions } = useAuthStore();
  const puedeEliminar = puedeEliminarGastos({ tipoUsuario: user?.tipo_usuario, permisos: userPermissions });
  const [pestana, setPestana] = useState(location.state?.pestana === PESTANA_SOLICITUDES ? PESTANA_SOLICITUDES : 'gastos');
  const [gastoASolicitar, setGastoASolicitar] = useState(null);
  const [historialGasto, setHistorialGasto] = useState(null);
  const [gastoParaOrden, setGastoParaOrden] = useState(null);
  const veHistorial = userPermissions?.[PERMISO_HISTORIAL] === true;

  const { datos: idsGuardados, recargar: cargarSolicitudes, ajustar: ajustarSolicitudes } =
    useListaGuardada(`gastos-solicitudes-${user?.id ?? ''}`, obtenerIdsConSolicitud);
  const idsConSolicitud = idsGuardados ?? SIN_SOLICITUDES;

  const { datos: ligasGuardadas, recargar: cargarLigas } = useListaGuardada(`gastos-ordenes-${user?.id ?? ''}`, pedirLigas);
  const ligas = ligasGuardadas ?? SIN_LIGAS;

  useEffect(() => {
    if (location.state?.pestana === PESTANA_SOLICITUDES) setPestana(PESTANA_SOLICITUDES);
  }, [location.state]);
  const {
    datos: gastosGuardados, cargando: loading, actualizando, error: errorGastos, recargar: fetchGastos,
  } = useListaGuardada(`gastos-${user?.id ?? ''}`, pedirGastos);
  const gastos = gastosGuardados ?? SIN_GASTOS;
  const fallo = Boolean(errorGastos);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showChart, setShowChart] = useState(false);

  const {
    search, filterCountry, filterType, filterCategory, filterSubcategory, filterDescription, startDate, endDate,
    page, rowsPerPage, orden, showFilters,
    set: setEstado, setFiltro, limpiarFiltros,
  } = useGastosFiltrosStore();
  const [chartCountry, setChartCountry] = useState('US');

  // Tasa USD -> MXN del día (misma fuente que usa el formulario de gastos en México)
  // para convertir en pantalla los gastos registrados en USD a su equivalente en pesos.
  const { exchangeRate, fetchExchangeRate: fetchMxnRate } = useFetchExchangeRate();
  const mxnRate = exchangeRate || listaRecordada(CLAVE_TASA) || '';
  useEffect(() => { if (!esReciente(CLAVE_TASA)) fetchMxnRate(); }, [fetchMxnRate]);
  useEffect(() => { if (exchangeRate) recordarLista(CLAVE_TASA, exchangeRate, empezarConsulta()); }, [exchangeRate]);

  const { expenseTypes, refetch: refetchTipos } = useFetchExpenseTypes();
  const { maintenanceCategories, refetch: refetchCategorias } = useFetchCategories();
  const { subcategories, refetch: refetchSubcategorias } = useFetchSubcategories();

  const uniqueCountries = useMemo(() => {
    const countries = new Set(gastos.map(g => g.pais).filter(Boolean));
    return ['All', ...Array.from(countries).sort()];
  }, [gastos]);

  const uniqueTypes = useMemo(
    () => ['All', ...expenseTypes.map(t => t.label).sort((a, b) => a.localeCompare(b, 'es'))],
    [expenseTypes],
  );

  const tipoSeleccionado = useMemo(
    () => expenseTypes.find(t => t.label === filterType) || null,
    [expenseTypes, filterType],
  );

  const uniqueCategories = useMemo(() => {
    const relevantes = tipoSeleccionado
      ? maintenanceCategories.filter(c => String(c.id_tipo_gasto) === String(tipoSeleccionado.value))
      : maintenanceCategories;
    return ['All', ...relevantes.map(c => c.label).sort((a, b) => a.localeCompare(b, 'es'))];
  }, [maintenanceCategories, tipoSeleccionado]);

  const categoriaSeleccionada = useMemo(
    () => maintenanceCategories.find(c => c.label === filterCategory) || null,
    [maintenanceCategories, filterCategory],
  );

  const uniqueSubcategories = useMemo(() => {
    if (!categoriaSeleccionada) return [];
    return subcategories
      .filter(sub => String(sub.id_categoria) === String(categoriaSeleccionada.value))
      .map(sub => sub.label)
      .sort((a, b) => a.localeCompare(b, 'es'));
  }, [subcategories, categoriaSeleccionada]);

  const haySubcategorias = uniqueSubcategories.length > 0;

  const actualizarPantalla = async () => {
    await Promise.all([
      fetchGastos(),
      cargarSolicitudes(),
      cargarLigas(),
      fetchMxnRate(),
      refetchTipos(),
      refetchCategorias(),
      refetchSubcategorias(),
    ]);
  };

  const filtered = useMemo(() => {
    let list = gastos;
    const q = search.trim().toLowerCase();

    if (q) {
      list = list.filter(g =>
        String(g.id_gasto).includes(q) ||
        (g.pais || '').toLowerCase().includes(q) ||
        (g.moneda || '').toLowerCase().includes(q)
      );
    }

    if (filterCountry !== 'All') {
        list = list.filter(g => g.pais === filterCountry);
    }

    if (filterType !== 'All') {
        list = list.filter(g => {
            if (!g.detalles || g.detalles.length === 0) return false;
            return g.detalles.some(d => d.tipo_gasto === filterType);
        });
    }

    if (filterCategory !== 'All') {
        list = list.filter(g => {
            if (!g.detalles || g.detalles.length === 0) return false;
            return g.detalles.some(d => d.nombre_categoria === filterCategory);
        });
    }

    if (filterSubcategory !== 'All') {
        list = list.filter(g => {
            if (!g.detalles || g.detalles.length === 0) return false;
            return g.detalles.some(d => d.nombre_subcategoria === filterSubcategory);
        });
    }

    const descripcionBuscada = normalizarTexto(filterDescription);
    if (descripcionBuscada) {
        list = list.filter(g => {
            if (!g.detalles || g.detalles.length === 0) return false;
            return g.detalles.some(d => normalizarTexto(d.descripcion_articulo).includes(descripcionBuscada));
        });
    }

    if (startDate || endDate) {
        list = list.filter(g => {
            const d = g.fecha_gasto;
            return (!startDate || d >= startDate) && (!endDate || d <= endDate);
        });
    }
    return list;
  }, [gastos, search, filterCountry, filterType, filterCategory, filterSubcategory, filterDescription, startDate, endDate]);

  const ordenados = useMemo(
    () => ordenarGastos(filtered, orden, mxnRate),
    [filtered, orden, mxnRate],
  );

  const totales = useMemo(() => {
    let usd = 0;
    let mxn = 0;
    let sinConversion = 0;
    for (const g of filtered) {
      usd += totalUSD(g);
      const { valor } = totalMXN(g, mxnRate);
      if (valor === null) sinConversion += 1;
      else mxn += valor;
    }
    return { usd, mxn, sinConversion, cuantos: filtered.length };
  }, [filtered, mxnRate]);

  const slice = rowsPerPage === -1 ? ordenados : ordenados.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  useEffect(() => {
    if (loading || rowsPerPage === -1) return;
    const ultimaPagina = Math.max(0, Math.ceil(ordenados.length / rowsPerPage) - 1);
    if (page > ultimaPagina) setEstado({ page: ultimaPagina });
  }, [loading, ordenados.length, rowsPerPage, page, setEstado]);

  const handleOrdenar = (campo) => {
    setEstado({ orden: siguienteOrden(orden, campo), page: 0 });
  };

  const activeFilterCount = useMemo(() => (
    [search, filterCountry !== 'All', filterType !== 'All', filterCategory !== 'All',
     filterSubcategory !== 'All', filterDescription.trim(), startDate, endDate]
      .filter(Boolean).length
  ), [search, filterCountry, filterType, filterCategory, filterSubcategory, filterDescription, startDate, endDate]);

  const handleFilterChange = (campo, value) => {
    if (campo === 'filterType') setFiltro({ filterType: value, filterCategory: 'All', filterSubcategory: 'All' });
    else if (campo === 'filterCategory') setFiltro({ filterCategory: value, filterSubcategory: 'All' });
    else setFiltro({ [campo]: value });
  };

  useEffect(() => {
    if (expenseTypes.length === 0 || maintenanceCategories.length === 0 || subcategories.length === 0) return;
    if (filterType !== 'All' && !uniqueTypes.includes(filterType)) {
      setEstado({ filterType: 'All', filterCategory: 'All', filterSubcategory: 'All', page: 0 });
    } else if (filterCategory !== 'All' && !uniqueCategories.includes(filterCategory)) {
      setEstado({ filterCategory: 'All', filterSubcategory: 'All', page: 0 });
    } else if (filterSubcategory !== 'All' && !uniqueSubcategories.includes(filterSubcategory)) {
      setEstado({ filterSubcategory: 'All', page: 0 });
    }
  }, [expenseTypes.length, maintenanceCategories.length, subcategories.length, uniqueTypes, uniqueCategories, uniqueSubcategories,
      filterType, filterCategory, filterSubcategory, setEstado]);

  const clearFilters = () => limpiarFiltros();

  const handleSuccess = () => {
      setIsModalOpen(false);
      fetchGastos();
      cargarLigas();
  };

  return (
    <Box sx={{ p: 0 }}>

      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={{ mt: 0.25 }}>
            Administrador de gastos
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center">
          <BotonActualizar onActualizar={actualizarPantalla} ocupado={actualizando} />

          <Button
            variant="outlined"
            startIcon={<InsertChartOutlinedIcon />}
            endIcon={showChart ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            aria-expanded={showChart}
            onClick={() => setShowChart(p => !p)}
            sx={{
              bgcolor: 'var(--surface)', borderColor: 'var(--line-strong)', color: 'var(--fg-2)',
              fontWeight: 600, textTransform: 'none', borderRadius: 2, 
            }}
          >
            Gráfica de gastos
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setIsModalOpen(true)} sx={DARK_BTN_SX}>
            Nuevo gasto
          </Button>
        </Stack>
      </Stack>

      {puedeEliminar && (
        <Box sx={TABS_WRAPPER_SX}>
          <Tabs value={pestana} onChange={(_, v) => setPestana(v)} TabIndicatorProps={{ sx: { display: 'none' } }} sx={{ minHeight: 36 }}>
            <Tab value="gastos" label="Gastos" sx={TAB_SX} disableRipple />
            <Tab
              value={PESTANA_SOLICITUDES}
              label={idsConSolicitud.size > 0 ? `Solicitudes de eliminación · ${idsConSolicitud.size}` : 'Solicitudes de eliminación'}
              sx={TAB_SX}
              disableRipple
            />
          </Tabs>
        </Box>
      )}

      {puedeEliminar && pestana === PESTANA_SOLICITUDES ? (
        <SolicitudesEliminacion usuarioId={user?.id} onCambio={() => { fetchGastos(); cargarSolicitudes(); }} />
      ) : (
      <>
      <Collapse in={showChart && !(fallo && gastos.length === 0)}>
        <Paper sx={{ p: 3, borderRadius: 2, border: '1px solid var(--line)', mb: 3 }} elevation={0}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} sx={{ mb: 1 }}>
            <Box>
              <Typography variant="h6" fontWeight={600} color="var(--fg)" sx={{ lineHeight: 1.3 }}>
                Gastos por tipo (acumulativo mensual)
              </Typography>
              <Typography variant="body2" color="var(--fg-subtle)">
                Últimos 12 meses · Total por mes dividido por Expense Type, en {chartCountry === 'MX' ? 'pesos mexicanos' : 'dólares'}
              </Typography>
            </Box>
            <ToggleButtonGroup
              value={chartCountry}
              exclusive
              size="small"
              onChange={(e, val) => val && setChartCountry(val)}
            >
              <ToggleButton value="US">USA</ToggleButton>
              <ToggleButton value="MX">México</ToggleButton>
            </ToggleButtonGroup>
          </Stack>
          <ExpenseTypeChart gastos={gastos} country={chartCountry} loading={loading} />
        </Paper>
      </Collapse>

      <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.5} sx={{ mb: 2 }}>
        <Button
          variant="outlined"
          startIcon={<FilterListIcon />}
          aria-expanded={showFilters}
          onClick={() => setEstado({ showFilters: !showFilters })}
        >
          {showFilters ? 'Ocultar filtros' : 'Mostrar filtros'}
          {activeFilterCount > 0 && <Badge tono="marca">{activeFilterCount}</Badge>}
        </Button>
        {activeFilterCount > 0 && <Button onClick={clearFilters}>Limpiar filtros</Button>}

        {!loading && !(fallo && gastos.length === 0) && (
          <Stack direction="row" alignItems="baseline" flexWrap="wrap" gap={2.5} sx={{ ml: 'auto', color: 'var(--fg-muted)' }}>
            <Typography variant="body2">
              {totales.cuantos} gasto{totales.cuantos === 1 ? '' : 's'}
              {totales.sinConversion > 0 && ` · ${totales.sinConversion} sin conversión a pesos`}
            </Typography>
            <Typography variant="body2">USD <Box component="strong" sx={{ ml: 0.5, color: 'var(--fg)', fontWeight: 650 }}>{money(totales.usd)}</Box></Typography>
            <Typography variant="body2">MXN <Box component="strong" sx={{ ml: 0.5, color: 'var(--fg)', fontWeight: 650 }}>{moneyMXN(totales.mxn)}</Box></Typography>
          </Stack>
        )}
      </Stack>

      <Collapse in={showFilters}>
        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                label="Buscar" placeholder="ID, país, moneda…" size="small" fullWidth
                value={search} onChange={(e) => handleFilterChange('search', e.target.value)}
                InputProps={{ startAdornment: <SearchIcon fontSize="small" /> }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                label="Descripción" placeholder="Llantas, aceite, filtro…" size="small" fullWidth
                value={filterDescription} onChange={(e) => handleFilterChange('filterDescription', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField select label="País" size="small" fullWidth value={filterCountry} onChange={(e) => handleFilterChange('filterCountry', e.target.value)}>
                {uniqueCountries.map((o) => <MenuItem key={o} value={o}>{o === 'All' ? 'Todos' : o}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField select label="Tipo de gasto" size="small" fullWidth value={filterType} onChange={(e) => handleFilterChange('filterType', e.target.value)}>
                {uniqueTypes.map((o) => <MenuItem key={o} value={o}>{o === 'All' ? 'Todos' : o}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField select label="Categoría" size="small" fullWidth value={filterCategory} onChange={(e) => handleFilterChange('filterCategory', e.target.value)}>
                {uniqueCategories.map((o) => <MenuItem key={o} value={o}>{o === 'All' ? 'Todas' : o}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                select label="Subcategoría" size="small" fullWidth disabled={!haySubcategorias}
                value={filterSubcategory} onChange={(e) => handleFilterChange('filterSubcategory', e.target.value)}
                helperText={filterCategory !== 'All' && !haySubcategorias ? `"${filterCategory}" no tiene subcategorías` : undefined}
              >
                <MenuItem value="All">{filterCategory === 'All' ? 'Selecciona una categoría' : 'Todas'}</MenuItem>
                {uniqueSubcategories.map((sub) => <MenuItem key={sub} value={sub}>{sub}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField label="Fecha inicio" type="date" size="small" fullWidth value={startDate} onChange={(e) => handleFilterChange('startDate', e.target.value)} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField label="Fecha fin" type="date" size="small" fullWidth value={endDate} onChange={(e) => handleFilterChange('endDate', e.target.value)} />
            </Grid>
          </Grid>
        </Paper>
      </Collapse>

      {fallo && <CargaFallida que="los gastos" hayDatos={gastos.length > 0} cargando={loading} onReintentar={fetchGastos} />}

      <TableContainer fijarUltima component={Paper} elevation={0} sx={{ border: '1px solid var(--line)', borderRadius: 2, overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX} />
              <CeldaOrdenable campo="id_gasto"     label="Gasto #"    orden={orden} onOrdenar={handleOrdenar} />
              <CeldaOrdenable campo="tipo"         label="Tipo de gasto" orden={orden} onOrdenar={handleOrdenar} />
              <CeldaOrdenable campo="fecha_gasto"  label="Fecha"         orden={orden} onOrdenar={handleOrdenar} />
              <CeldaOrdenable campo="pais"         label="País"      orden={orden} onOrdenar={handleOrdenar} />
              <CeldaOrdenable campo="usd"          label="Total (USD)"  orden={orden} onOrdenar={handleOrdenar} align="right" />
              <CeldaOrdenable campo="mxn"          label="Total (MXN)"   orden={orden} onOrdenar={handleOrdenar} align="right" />
              <CeldaOrdenable campo="created_name" label="Creado por"   orden={orden} onOrdenar={handleOrdenar} />
              <CeldaOrdenable campo="updated_name" label="Editado por"   orden={orden} onOrdenar={handleOrdenar} />
              <TableCell align="right" sx={HEADER_CELL_SX}>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <FilasCargando columnas={10} />
            ) : slice.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                  <Typography variant="body2" color="var(--fg-subtle)" fontWeight={600}>{fallo && gastos.length === 0 ? 'Sin datos por mostrar.' : 'No se encontraron gastos.'}</Typography>
                  {!(fallo && gastos.length === 0) && <Typography variant="caption" color="var(--fg-subtle)">Ajusta los filtros o registra un nuevo gasto.</Typography>}
                </TableCell>
              </TableRow>
            ) : (
              slice.map((g) => (
                <GastoRow
                  key={g.id_gasto}
                  gasto={g}
                  navigate={navigate}
                  mxnRate={mxnRate}
                  puedeEliminar={puedeEliminar}
                  onEliminado={() => { fetchGastos(); cargarSolicitudes(); }}
                  puedeSolicitar
                  solicitudPendiente={idsConSolicitud.has(String(g.id_gasto))}
                  onSolicitar={setGastoASolicitar}
                  ordenes={ligas.ordenes.get(String(g.id_gasto))}
                  onCrearOrden={ligas.disponible && esGastoDeMantenimiento(g) ? setGastoParaOrden : undefined}
                  onHistorial={veHistorial ? setHistorialGasto : undefined}
                />
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={{ bgcolor: 'var(--surface)', border: '1px solid var(--line)', borderTop: 'none', borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
          <TablePagination
            rowsPerPageOptions={[20, 40, 60, { label: 'All', value: -1 }]} 
            component="div" count={ordenados.length} rowsPerPage={rowsPerPage} page={page}
            onPageChange={(e, n) => setEstado({ page: n })} onRowsPerPageChange={(e) => setEstado({ rowsPerPage: parseInt(e.target.value, 10), page: 0 })}
            sx={{ color: 'var(--fg-muted)', '.ImaTablePagination-selectLabel, .ImaTablePagination-displayedRows': { fontSize: '0.8rem' } }}
          />
      </Box>

      </>
      )}

      <HistorialDialog
        entidad={historialGasto ? ENTIDAD_HISTORIAL.GASTO : null}
        id={historialGasto?.id_gasto}
        titulo={`Gasto #${historialGasto?.id_gasto ?? ''}`}
        onClose={() => setHistorialGasto(null)}
      />

      <SolicitarEliminacionDialog
        gasto={gastoASolicitar}
        onClose={() => setGastoASolicitar(null)}
        onEnviada={(id) => ajustarSolicitudes((previas) => new Set(previas).add(String(id)))}
      />

      <ExpenseModal 
          open={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          onSuccess={handleSuccess} 
          puedeSeguirPendiente={ligas.disponible}
      />

      {gastoParaOrden && (
        <CrearOrdenDeGastoDialog
          gasto={gastoParaOrden}
          ordenes={ligas.ordenes.get(String(gastoParaOrden.id_gasto))}
          onClose={() => setGastoParaOrden(null)}
          onCreada={() => { setGastoParaOrden(null); cargarLigas(); }}
        />
      )}

    </Box>
  );
};

export default AdminGastos;
