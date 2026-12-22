import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Box,
  Typography,
  CircularProgress,
  Stack,
} from '../../shared/ui/piezas';

import { InspeccionRow } from '../../features/inspections/ui/InspeccionRow'; 
import { finalizarInspeccion, obtenerHallazgosFinales, obtenerInspeccionesFinales } from '../../entities/inspection';
import { mensajeDeError } from '../../shared/api';
import { Pestanas, Selector, usePaginacion, Paginacion, TABLE_CONTAINER_SX, HEADER_ROW_SX, HEADER_CELL_SX, notify } from '../../shared/ui';


/**
 * Inspección final de un viaje, antes de cerrarlo.
 *
 * @returns {object} La pantalla.
 */
const InspeccionFinalPage = () => {
  const [rows, setRows] = useState([]);                      
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [errorSummary, setErrorSummary] = useState('');

  const [openByTrip, setOpenByTrip] = useState({});          
  const [detailsByTrip, setDetailsByTrip] = useState({});    
  const [loadingByTrip, setLoadingByTrip] = useState({});     
  const [errorByTrip, setErrorByTrip] = useState({}); 
  
  const [tabValue, setTabValue] = useState(0);

  const [countryFilter, setCountryFilter] = useState('All');

  const filteredRows = useMemo(() => {
    let result = rows;

    if (tabValue === 0) {
        result = result.filter(r => r.status !== 1);
    } else {
        result = result.filter(r => r.status === 1);
    }

    if (countryFilter !== 'All') {
        result = result.filter(r => r.country_code === countryFilter);
    }

    return result;
  }, [rows, tabValue, countryFilter]);

  const groupIfNeeded = useCallback((data) => {
    if (data.motor || data.exterior || data.neumaticos || data.cabina || data.remolque || data.otro) {
        return {
          motor: data.motor || [], exterior: data.exterior || [], neumaticos: data.neumaticos || [],
          cabina: data.cabina || [], remolque: data.remolque || [], otro: data.otro || [],
        };
      }
      const flat = data.rows || data.row || [];
      const grouped = { motor: [], exterior: [], neumaticos: [], cabina: [], remolque: [], otro: [] };
      flat.forEach((r) => {
        const cat = (r.categoria || '').toLowerCase();
        if (grouped[cat] !== undefined) {
          grouped[cat].push({
            id: r.id,
            contenido: r.contenido,
            fecha: r.fecha || r.fecha_creacion || null,
          });
        }
      });
      return grouped;
  }, []);

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    setErrorSummary('');
    try {
       const list = await obtenerInspeccionesFinales();

        const normalized = list.map(r => ({
        ...r,
        status: Number(r.status),
        cnt_motor: Number(r.cnt_motor ?? 0), cnt_exterior: Number(r.cnt_exterior ?? 0), 
        cnt_neumaticos: Number(r.cnt_neumaticos ?? 0), cnt_cabina: Number(r.cnt_cabina ?? 0),
        cnt_remolque: Number(r.cnt_remolque ?? 0), cnt_otro: Number(r.cnt_otro ?? 0), total_cnt: Number(r.total_cnt ?? 0),
        }));

        setRows(normalized);
    } catch (e) {
      setErrorSummary(mensajeDeError(e, 'No se pudo cargar el resumen.'));
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const fetchDetail = useCallback(async (viajeId) => {
    if (detailsByTrip[viajeId]) return;
    setLoadingByTrip((p) => ({ ...p, [viajeId]: true }));
    setErrorByTrip((p) => ({ ...p, [viajeId]: '' }));
    try {
        const grouped = groupIfNeeded(await obtenerHallazgosFinales(viajeId));
        setDetailsByTrip((p) => ({ ...p, [viajeId]: grouped }));
    } catch (e) {
      setErrorByTrip((p) => ({ ...p, [viajeId]: mensajeDeError(e, 'No se pudo cargar el detalle.') }));
    } finally {
      setLoadingByTrip((p) => ({ ...p, [viajeId]: false }));
    }
  }, [detailsByTrip, groupIfNeeded]);

  const toggleOpen = async (viajeId) => {
    const next = !openByTrip[viajeId];
    setOpenByTrip((p) => ({ ...p, [viajeId]: next }));
    if (next) await fetchDetail(viajeId);
  };

  const handleFinalizar = async (viajeId) => {
      
      const confirmado = await notify.confirmar({
            titulo: '¿Finalizar inspección?',
            mensaje: "La inspección quedará como finalizada.",
            confirmar: 'Finalizar',
        });

      if (!confirmado) return;

    try {
      await finalizarInspeccion(viajeId);
      notify.exito('Inspección finalizada');
      fetchSummary();
    } catch (e) {
      notify.error(mensajeDeError(e, 'No se pudo finalizar la inspección.'));
    }
  };

  const { visibles, props: propsPaginacion } = usePaginacion(filteredRows)

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" component="h1" fontWeight={600} gutterBottom sx={{ mb: 3 }}>
        Inspecciones de camiones
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Pestanas
            valor={tabValue}
            onChange={setTabValue}
            pestanas={[{ etiqueta: 'Pendientes' }, { etiqueta: 'Completadas' }]}
        />

        <Selector
            valor={countryFilter}
            onChange={setCountryFilter}
            opciones={[
                { valor: 'All', etiqueta: 'Todos' },
                { valor: 'US', etiqueta: 'USA' },
                { valor: 'MX', etiqueta: 'México' },
            ]}
            sx={{ mb: { xs: 1, sm: 0 } }}
        />
      </Box>

      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Button variant="contained" onClick={fetchSummary} size="small">Refrescar</Button>
        {loadingSummary && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={20} /> <Typography variant="body2">Cargando…</Typography>
            </Box>
        )}
        {!!errorSummary && (
            <Typography color="error" sx={{ ml: 1 }}>Error: {errorSummary}</Typography>
        )}
      </Stack>

      <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table stickyHeader size="small" sx={{ minWidth: 900 }} aria-label="inspecciones">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX} />
              <TableCell sx={HEADER_CELL_SX}>Trip #</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Driver</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Camión</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Fallas</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Estatus</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Último driver</TableCell>
              <TableCell align="center" sx={HEADER_CELL_SX}>Acciones</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {visibles.map((row) => {
              const viajeId = row.viaje_id;
              const abierto = !!openByTrip[viajeId];
              const loading = !!loadingByTrip[viajeId];
              const error = errorByTrip[viajeId];
              const det = detailsByTrip[viajeId];
              
              return (
                <InspeccionRow 
                    key={viajeId} 
                    row={row} 
                    abierto={abierto} 
                    loading={loading} 
                    error={error} 
                    det={det} 
                    toggleOpen={toggleOpen} 
                    handleFinalizar={handleFinalizar} 
                />
              );
            })}
             {visibles.length === 0 && !loadingSummary && (
                <TableRow>
                    <TableCell colSpan={8} align="center">
                        <Typography color="text.secondary" sx={{ py: 3 }}>
                            {tabValue === 0 
                                ? "No hay inspecciones pendientes." 
                                : "No hay inspecciones completadas."}
                        </Typography>
                    </TableCell>
                </TableRow>
              )}
          </TableBody>
        </Table>
      </TableContainer>

      <Paginacion {...propsPaginacion} />
    </Box>
  );
};

export default InspeccionFinalPage;