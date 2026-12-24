import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    TextField, Button, Stack, Tabs, Tab, InputAdornment, Grid, Chip
} from '@/components/ui/piezas'; 
import { PantallaCargando } from '@/components/ui/cargando';
import { useNavigate } from 'react-router-dom';
import Swal from '@/components/ui/dialogo';
import { Visibility as VisibilityIcon, Search as SearchIcon } from '../../components/ui/iconos';
import { CargaFallida } from '@/components/ui/cargaFallida';
import BotonActualizar from '../../components/BotonActualizar';
import {
    PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, TABS_WRAPPER_SX, TAB_SX, CARD_SX, SECTION_LABEL_SX,
    HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX, CHIP_NEUTRO_SX, CELL_STRONG_SX, CELL_SX, CELL_MUTED_SX,
    GHOST_BTN_SX, INPUT_SX,
} from '../../styles/estilosTabla';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

const PILDORAS_SX = { minHeight: 0, '& .ImaTabs-flexContainer': { gap: 0.5 } };
const VER_BTN_SX = { ...GHOST_BTN_SX, px: 1.5, py: 0.4, fontSize: '0.78rem' };

const money = (v) => {
    return new Intl.NumberFormat('en-US', { 
        style: 'currency', 
        currency: 'USD',
        minimumFractionDigits: 2,
        currencyDisplay: 'symbol' 
    }).format(Number(v || 0));
};

//Administrador de gastos por viaje
const GastosAdmin = () => {
  const navigate = useNavigate();
  const apiHost = import.meta.env.VITE_API_HOST;

  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(true); 

  const [countryFilter, setCountryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [fallo, setFallo] = useState(false);

  // ** LÓGICA DE FETCH **
  const fetchGastos = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiHost}/formularios.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'op=getAll_gastos'
      });
      const data = await response.json();
      if (data.status === 'success') {
        const formatted = data.id.map(t => ({
          trip_number: t.trip_number,
          nomenclatura: t.nomenclatura,
          country_code: t.country_code,
          trip_id: t.trip_id,
          fecha: t.fecha,
          registros: t.registros,
          monto: t.monto,
          nombre: t.nombre
        }));
        setRegistros(formatted);
        setFallo(false);
      } else setFallo(true);
    } catch (error) {
      console.error('Error al obtener gastos de viaje:', error);
      setFallo(true);
    } finally {
        setLoading(false);
    }
  }, [apiHost]);

  useEffect(() => { fetchGastos(); }, [fetchGastos]);

  const filteredRegistros = useMemo(() => {
      let result = registros;

      if (countryFilter !== 'All') {
          result = result.filter(r => r.country_code === countryFilter);
      }

      const searchLower = search.toLowerCase();
      if (searchLower) {
          result = result.filter(r =>
              String(r.nomenclatura || r.trip_number || '').toLowerCase().includes(searchLower) ||
              String(r.nombre || '').toLowerCase().includes(searchLower)
          );
      }

      return result;
  }, [registros, search, countryFilter]);


  const handleVer = (tripId) => {
    navigate(`/detalle-gastos/${tripId}`); 
  };

  const paginas = usePaginacion(filteredRegistros, { reiniciarCon: `${search}|${countryFilter}` });
  if (loading && registros.length === 0) return <PantallaCargando />;

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Gastos · Viajes</Typography>
          <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
            Gastos de viajes
          </Typography>
        </Box>
        <BotonActualizar onActualizar={fetchGastos} />
      </Stack>

      <Box sx={TABS_WRAPPER_SX}>
        <Tabs value={countryFilter} onChange={(e, val) => val && setCountryFilter(val)} TabIndicatorProps={{ sx: { display: 'none' } }} sx={PILDORAS_SX}>
          <Tab value="All" label="Todos" disableRipple sx={TAB_SX} />
          <Tab value="US" label="USA" disableRipple sx={TAB_SX} />
          <Tab value="MX" label="México" disableRipple sx={TAB_SX} />
        </Tabs>
      </Box>

      <Paper elevation={0} sx={{ ...CARD_SX, mb: 3 }}>
        <Grid container spacing={2} alignItems="flex-end">
          <Grid size={{ xs: 12, sm: 8, md: 4 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Buscar por Trip # o driver"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ bgcolor: 'var(--surface)' }}
              slotProps={{
                input: {
                  sx: INPUT_SX,
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 18, color: 'var(--fg-subtle)' }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Grid>
        </Grid>
      </Paper>

      {fallo && <CargaFallida que="los gastos de viaje" hayDatos={registros.length > 0} cargando={loading} onReintentar={fetchGastos} />}

      <TableContainer fijarUltima component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table size="small" aria-label="Gastos de viajes">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={{ ...HEADER_CELL_SX, whiteSpace: 'nowrap' }}>Trip #</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, whiteSpace: 'nowrap' }}>Actualizado</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, whiteSpace: 'nowrap', textAlign: 'right' }}>Registros</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, whiteSpace: 'nowrap', textAlign: 'right' }}>Costo total</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, whiteSpace: 'nowrap' }}>Último driver</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, whiteSpace: 'nowrap', textAlign: 'center', width: 120 }}>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredRegistros.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <Typography color="var(--fg-subtle)" variant="body2">{fallo && registros.length === 0 ? 'Sin datos por mostrar.' : 'No se encontraron registros de gastos de viaje.'}</Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginas.visibles.map((row) => (
                <TableRow key={row.trip_id} hover>
                  <TableCell component="th" scope="row" sx={{ ...CELL_STRONG_SX, whiteSpace: 'nowrap' }}>
                    {row.nomenclatura || row.trip_number}
                  </TableCell>
                  <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: 'nowrap', fontVariantNumeric: 'lining-nums' }}>{row.fecha}</TableCell>
                  <TableCell align="right">
                    <Chip size="small" label={row.registros} sx={{ ...CHIP_NEUTRO_SX, minWidth: 32 }} />
                  </TableCell>
                  <TableCell align="right" sx={{ ...CELL_STRONG_SX, fontWeight: 600, fontVariantNumeric: 'lining-nums' }}>
                    {money(row.monto)}
                  </TableCell>
                  <TableCell sx={CELL_SX}>{row.nombre}</TableCell>
                  <TableCell align="center">
                    <Button variant="outlined" size="small" startIcon={<VisibilityIcon sx={{ fontSize: 16 }} />} onClick={() => handleVer(row.trip_id)} sx={VER_BTN_SX}>
                      Ver
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Paginacion {...paginas.props} />
    </Box>
  );
};

export default GastosAdmin;