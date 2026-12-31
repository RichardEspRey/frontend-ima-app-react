import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Button, Box, Typography, CircularProgress, Stack, Tabs, Tab, ToggleButtonGroup,
  ToggleButton
} from '@/components/ui/piezas';
import { useNavigate } from 'react-router-dom';
import Swal from '@/components/ui/dialogo';

import { InspeccionRow } from '../../components/InspeccionRow'; 
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';


const OPS = {
  SUMMARY: 'All_CL_Final',          
  DETAIL: 'collapse_CL_Final',    
  DETAIL_TRIP_PARAM: 'trip_id',     
};

const Inspeccion_final = () => {
  const navigate = useNavigate();
  const apiHost = import.meta.env.VITE_API_HOST;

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

  // Helpers 
  const toFormBody = useCallback((obj) =>
    Object.entries(obj)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v ?? '')}`)
      .join('&'), []);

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
      const resp = await fetch(`${apiHost}/formularios.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: toFormBody({ op: OPS.SUMMARY }),
      });
      const data = await resp.json();
      if (data.status === 'success') {
       const list = data.rows || data.row || data.data || [];

        const normalized = list.map(r => ({
        ...r,
        status: Number(r.status),
        cnt_motor: Number(r.cnt_motor ?? 0), cnt_exterior: Number(r.cnt_exterior ?? 0), 
        cnt_neumaticos: Number(r.cnt_neumaticos ?? 0), cnt_cabina: Number(r.cnt_cabina ?? 0),
        cnt_remolque: Number(r.cnt_remolque ?? 0), cnt_otro: Number(r.cnt_otro ?? 0), total_cnt: Number(r.total_cnt ?? 0),
        }));

        setRows(normalized);
      } else {
        setErrorSummary(data.message || 'No se pudo cargar el resumen.');
      }
    } catch (e) {
      setErrorSummary('No se pudo cargar el resumen. Revisa tu conexión.');
    } finally {
      setLoadingSummary(false);
    }
  }, [apiHost, toFormBody]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const fetchDetail = useCallback(async (viajeId) => {
    if (detailsByTrip[viajeId]) return;
    setLoadingByTrip((p) => ({ ...p, [viajeId]: true }));
    setErrorByTrip((p) => ({ ...p, [viajeId]: '' }));
    try {
      const resp = await fetch(`${apiHost}/formularios.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: toFormBody({ op: OPS.DETAIL, [OPS.DETAIL_TRIP_PARAM]: viajeId }),
      });
      const data = await resp.json();
      if (data.status === 'success') {
        const grouped = groupIfNeeded(data);
        setDetailsByTrip((p) => ({ ...p, [viajeId]: grouped }));
      } else {
        setErrorByTrip((p) => ({ ...p, [viajeId]: data.message || 'No se pudo cargar el detalle.' }));
      }
    } catch (e) {
      setErrorByTrip((p) => ({ ...p, [viajeId]: 'No se pudo cargar el detalle. Revisa tu conexión.' }));
    } finally {
      setLoadingByTrip((p) => ({ ...p, [viajeId]: false }));
    }
  }, [apiHost, detailsByTrip, toFormBody, groupIfNeeded]);


  const toggleOpen = async (viajeId) => {
    const next = !openByTrip[viajeId];
    setOpenByTrip((p) => ({ ...p, [viajeId]: next }));
    if (next) await fetchDetail(viajeId);
  };

  const handleFinalizar = async (viajeId) => {
      const formDataToSend = new FormData();
      formDataToSend.append('op', 'U_CL_Final');
      formDataToSend.append('trip_id', viajeId);
      
      const { isConfirmed } = await Swal.fire({
            title: '¿Finalizar inspección?',
            text: "La inspección quedará como finalizada.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Finalizar',
            cancelButtonText: 'Cancelar',
        });

      if (!isConfirmed) return;

    try {
      const response = await fetch(`${apiHost}/formularios.php`, {
        method: 'POST',
        body: formDataToSend,
      });

      const data = await response.json();
    
      if (data.status === 'success' || data.status === 'successU') {
         Swal.fire('Inspección finalizada', '', 'success');
         fetchSummary();
      } else {
        Swal.fire('No se pudo completar la operación', data.message || 'No se pudo finalizar la inspección.', 'error');
      }

    } catch (error) {
      Swal.fire('No se pudo finalizar', 'Revisa tu conexión.', 'error');
    }
  };

  const paginas = usePaginacion(filteredRows, { reiniciarCon: `${tabValue}|${countryFilter}` });
  return (
    <Box>
      {/* Título Principal  */}
      <Typography variant="h4" component="h1" fontWeight={600} gutterBottom sx={{ mb: 3 }}>
        Inspecciones de camiones
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Tabs 
            value={tabValue} 
            onChange={(e, newValue) => setTabValue(newValue)}
            textColor="primary"
            indicatorColor="primary"
        >
            <Tab label="Pendientes" sx={{ fontWeight: 600, textTransform: 'none', fontSize: '1rem' }} />
            <Tab label="Completadas" sx={{ fontWeight: 600, textTransform: 'none', fontSize: '1rem' }} />
        </Tabs>

        <ToggleButtonGroup
            value={countryFilter}
            exclusive
            onChange={(e, val) => val && setCountryFilter(val)}
            size="small"
            color="primary"
            sx={{ mb: { xs: 1, sm: 0 } }}
        >
            <ToggleButton value="All" sx={{ fontWeight: 650, px: 3 }}>Todos</ToggleButton>
            <ToggleButton value="US" sx={{ fontWeight: 650, px: 3 }}>USA</ToggleButton>
            <ToggleButton value="MX" sx={{ fontWeight: 650, px: 3 }}>México</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* Toolbar y Estado de Carga */}
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Button variant="contained" onClick={fetchSummary} size="small">Refrescar</Button>
        {loadingSummary && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={20} /> <Typography variant="body2">Cargando…</Typography>
            </Box>
        )}
      </Stack>

      {errorSummary && <CargaFallida que="las inspecciones" hayDatos={rows.length > 0} cargando={loadingSummary} onReintentar={fetchSummary} />}

      <TableContainer component={Paper}>
        <Table stickyHeader size="small" sx={{ minWidth: 900 }} aria-label="inspecciones">
          <TableHead>
            <TableRow>
              <TableCell />
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Trip number</TableCell>
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Driver</TableCell>
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Truck</TableCell>
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Fallas</TableCell>
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Último driver</TableCell>
              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap', textAlign: 'center' }}>Acciones</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginas.visibles.map((row) => {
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
             {filteredRows.length === 0 && !loadingSummary && (
                <TableRow>
                    <TableCell colSpan={8} align="center">
                        <Typography color="text.secondary" sx={{ py: 3 }}>
                            {errorSummary && rows.length === 0 ? 'Sin datos por mostrar.' : tabValue === 0
                                ? "No hay inspecciones pendientes." 
                                : "No hay inspecciones completadas."}
                        </Typography>
                    </TableCell>
                </TableRow>
              )}
          </TableBody>
        </Table>
      </TableContainer>
      <Paginacion {...paginas.props} />
    </Box>
  );
};

export default Inspeccion_final;