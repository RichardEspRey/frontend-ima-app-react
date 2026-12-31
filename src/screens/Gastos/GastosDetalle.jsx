import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
    Button, Box, Typography, Stack,
} from '@/components/ui/piezas';
import { PantallaCargando } from '@/components/ui/cargando';
import { ArrowBack as ArrowBackIcon, EditOutlined as EditOutlinedIcon } from '../../components/ui/iconos';
import { ResumenRegistro } from '../../components/EditorRegistro';
import {
    PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX,
    CELL_STRONG_SX, CELL_SX, CELL_MUTED_SX, GHOST_BTN_SX,
} from '../../styles/estilosTabla';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

const EDITAR_BTN_SX = { ...GHOST_BTN_SX, px: 1.5, py: 0.4, fontSize: '0.78rem' };

const apiHost = import.meta.env.VITE_API_HOST;

const money = (v) =>
  new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD', 
    minimumFractionDigits: 2, 
    currencyDisplay: 'symbol' 
  }).format(Number(v || 0));

const GastosDetalle = () => {
  const navigate = useNavigate();
  const { tripId } = useParams();
  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(false);

  const fetchGasto = useCallback(async () => {
    setLoading(true);
    try {
        const formDataToSend = new FormData();
        formDataToSend.append('op', 'get_registers_gasto');
        formDataToSend.append('trip_id', tripId);

        const response = await fetch(`${apiHost}/formularios.php`, {
            method: 'POST',
            body: formDataToSend
        });
        const data = await response.json();

        setFallo(false);
        if (data.status === 'success') {
            const formatted = data.id.map(t => ({
                trip_number: t.trip_number,
                id: t.id,
                trip_id: t.trip_id,
                fecha: t.fecha,
                monto: t.monto,
                tipo: t.tipo_gasto,
                nombre: t.nombre
            }));
            setRegistros(formatted);
        }
    } catch (error) { console.error('Error al cargar los registros:', error); setFallo(true); } finally {
        setLoading(false);
    }
  }, [tripId]);

  useEffect(() => { 
      fetchGasto(); 
  }, [fetchGasto]);

  const handleVer = (id, trip_id) => {
    navigate(`/editor-gastos/${id}/${trip_id}`);
  };

  const cancelar = () => {
    navigate(`/admin-gastos`);
  }

  const paginas = usePaginacion(registros);
  if (loading) return <PantallaCargando />;

  const total = registros.reduce((suma, row) => suma + Number(row.monto || 0), 0);

  return (
   <Box sx={PAGE_SHELL_SX}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Gastos · Viajes</Typography>
            <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
                Gastos del viaje
            </Typography>
            <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
                Gastos registrados en el viaje #{registros[0]?.trip_number || tripId}.
            </Typography>
          </Box>
          <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={cancelar} sx={GHOST_BTN_SX}>
            Volver
          </Button>
      </Stack>

      {fallo && <CargaFallida que="los gastos" hayDatos={registros.length > 0} cargando={loading} onReintentar={fetchGasto} />}

      {!(fallo && registros.length === 0) && <ResumenRegistro
        datos={[
          { etiqueta: 'Viaje', valor: registros[0]?.trip_number || tripId },
          { etiqueta: 'Registros', valor: String(registros.length) },
          { etiqueta: 'Total', valor: money(total), destacado: true },
        ]}
      />}

      <TableContainer fijarUltima component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table sx={{ minWidth: 800 }} aria-label="expenses detail table" size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>No.</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Trip</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Actualizado</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Tipo de gasto</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Total ($)</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Driver</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {registros.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                        <Typography color="var(--fg-subtle)" variant="body2">{fallo ? 'Sin datos por mostrar.' : 'No hay registros de gastos para este viaje.'}</Typography>
                    </TableCell>
                </TableRow>
            ) : (
                paginas.visibles.map((row, idx) => (
                <TableRow key={row.id} hover>
                    <TableCell sx={CELL_MUTED_SX}>{paginas.desde + idx + 1}</TableCell>
                    <TableCell sx={CELL_STRONG_SX}>{row.trip_number}</TableCell>
                    <TableCell sx={{ ...CELL_MUTED_SX, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{row.fecha}</TableCell>
                    <TableCell sx={CELL_SX}>{row.tipo}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, color: 'var(--red-700)', fontVariantNumeric: 'tabular-nums' }}>
                        {money(row.monto)}
                    </TableCell>
                    <TableCell sx={CELL_SX}>{row.nombre}</TableCell>
                    <TableCell align="center">
                        <Button variant="outlined" size="small" startIcon={<EditOutlinedIcon sx={{ fontSize: 16 }} />} onClick={() => handleVer(row.id, row.trip_id)} sx={EDITAR_BTN_SX}>
                            Editar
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

export default GastosDetalle;