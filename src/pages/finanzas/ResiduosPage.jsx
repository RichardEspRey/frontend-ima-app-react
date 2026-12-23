import React, { useEffect, useMemo, useState } from 'react';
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
} from '../../shared/ui/piezas';
import { obtenerCostosDeViajes } from '../../entities/finance';
import { AvisoCarga, SIN_DATOS, FilasEsqueleto, PageHeader, PAGE_SHELL_SX, TABLE_CONTAINER_SX, HEADER_ROW_SX, HEADER_CELL_SX, usePaginacion, Paginacion } from '../../shared/ui';

/**
 * Formatea una cantidad como `$#,###.##`, sin el prefijo MX.
 *
 * @param {number} v La cantidad.
 * @returns {string} La cantidad formateada.
 */
const money = (v) =>
  `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Residuos de viaje: lo que quedó sin conciliar al cerrarlos.
 *
 * @returns {object} La pantalla.
 */
const ResiduosPage = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(null);
  const [search, setSearch] = useState('');

  const fetchResiduoTrips = async () => {
    setLoading(true);
    try {
        const norm = (await obtenerCostosDeViajes()).map((t) => {
          const rate = Number(t.rate_tarifa ?? 0);
          const diesel = Number(t.diesel ?? 0);
          const gastos = Number(t.gastos ?? 0);
          return {
            trip_id: Number(t.trip_id),
            trip_number: t.trip_number ?? '',
            status: t.status ?? '',
            creation_date: t.creation_date ?? '',
            nombre: t.nombre ?? '',
            rate_tarifa: rate,
            diesel,
            gastos,
            utilidad: rate - (diesel + gastos),
          };
        });
        setRows(norm);
        setFallo(null);
    } catch (e) {
      console.error('No se pudieron cargar los residuos:', e);
      setFallo(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchResiduoTrips(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(r => (r.trip_number || '').toLowerCase().includes(q));
  }, [rows, search]);

  const { visibles, porPagina, props: propsPaginacion } = usePaginacion(filtered, { porPagina: 10 })

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        titulo="Residuos de viajes"
        acciones={
          <>
            <TextField
              size="small"
              placeholder="Buscar por Trip number"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button variant="outlined" onClick={fetchResiduoTrips}>Recargar</Button>
          </>
        }
      />
      <AvisoCarga error={fallo} que="los residuos" hayDatos={rows.length > 0} onReintentar={fetchResiduoTrips} />

      <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Trip #</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Driver</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Estatus</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Creado</TableCell>
              <TableCell align="right" sx={HEADER_CELL_SX}>Rate</TableCell>
              <TableCell align="right" sx={HEADER_CELL_SX}>Diesel</TableCell>
              <TableCell align="right" sx={HEADER_CELL_SX}>Gastos</TableCell>
              <TableCell align="right" sx={HEADER_CELL_SX}>Utilidad</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <FilasEsqueleto columnas={8} filas={Math.min(porPagina, 10)} />
            ) : visibles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center">
                  <Typography color="text.secondary" sx={{ py: 3 }}>{fallo && rows.length === 0 ? SIN_DATOS : 'Sin registros.'}</Typography>
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((r) => (
                <TableRow key={r.trip_id} hover>
                  <TableCell>{r.trip_number}</TableCell>
                  <TableCell>{r.nombre}</TableCell>
                  <TableCell>{r.status}</TableCell>
                  <TableCell>{r.creation_date}</TableCell>
                  <TableCell align="right">{money(r.rate_tarifa)}</TableCell>
                  <TableCell align="right">{money(r.diesel)}</TableCell>
                  <TableCell align="right">{money(r.gastos)}</TableCell>
                  <TableCell align="right">{money(r.utilidad)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Paginacion {...propsPaginacion} />
    </Box>
  );
};

export default ResiduosPage;
