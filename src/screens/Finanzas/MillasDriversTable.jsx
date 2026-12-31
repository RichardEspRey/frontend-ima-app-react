import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody,
  TextField, Box, Typography, Button, InputAdornment, Stack, Container
} from "@/components/ui/piezas";
import { PantallaCargando } from '@/components/ui/cargando';
import Swal from '@/components/ui/dialogo';
import { useNavigate } from 'react-router-dom';

import {
  Save as SaveIcon, ArrowBack as ArrowBackIcon, Search as SearchIcon, Person as PersonIcon,
  AttachMoney as AttachMoneyIcon,
} from '../../components/ui/iconos';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';

const MillasDriversTable = () => {
  const navigate = useNavigate();
  const apiHost = import.meta.env.VITE_API_HOST;

  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(false);
  const [rates, setRates] = useState([]);
  const [search, setSearch] = useState("");

  const fetchMillas = useCallback(async () => {
    try {
      const res = await fetch(`${apiHost}/formularios.php`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "op=get_millasDriver"
      });
      const json = await res.json();

      if (json.status === "success") {
        const formatted = json.data.map(d => ({
          driver_id: d.driver_id,
          name: d.nombre,
          rate: d.valor_milla ?? ""
        }));
        setRates(formatted);
        setFallo(false);
      } else setFallo(true);
    } catch (err) {
      console.error("Error cargando millas:", err);
      setFallo(true);
    } finally {
      setLoading(false);
    }
  }, [apiHost]);

  useEffect(() => {
    fetchMillas();
  }, [fetchMillas]);

  const handleChange = (driver_id, value) => {
    if (!/^\d*\.?\d*$/.test(value)) return;

    setRates(prev =>
      prev.map(r =>
        r.driver_id === driver_id ? { ...r, rate: value } : r
      )
    );
  };

  const handleSave = async () => {
    const payload = rates.map(r => ({
      driver_id: r.driver_id,
      valor_milla: Number(r.rate) || 0
    }));

    const fd = new FormData();
    fd.append("op", "I_update_millasDriverBulk");
    fd.append("items", JSON.stringify(payload));

    Swal.fire({ title: "Guardando…", allowOutsideClick: false, didOpen: () => Swal.showLoading() });

    try {
      const res = await fetch(`${apiHost}/formularios.php`, {
        method: "POST",
        body: fd
      });
      const json = await res.json();

      if (json.status === "success") {
        Swal.fire({ icon: "success", title: "Tarifas actualizadas", timer: 1500, showConfirmButton: false });
      } else {
        Swal.fire('No se pudo completar la operación', json.message || "Ocurrió un error inesperado", "error");
      }
    } catch (err) {
      Swal.fire('No se pudo conectar con el servidor', '', "error");
    }
  };

  const filteredRates = useMemo(() => {
    if (!search) return rates;
    const q = search.toLowerCase();
    return rates.filter(r => r.name.toLowerCase().includes(q));
  }, [rates, search]);

  const paginas = usePaginacion(filteredRates, { reiniciarCon: search });
  if (loading) return <PantallaCargando />;

  return (
    <Container maxWidth={false} disableGutters sx={{ pb: 4 }}>
      
      <Paper variant="outlined" sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems="center" spacing={2}>
          
          <Box>
            <Typography variant="h5" component="h1" fontWeight={600} color="text.primary">
              Tarifas por conductor
            </Typography>
          </Box>

          <Stack direction="row" spacing={2} width={{ xs: '100%', md: 'auto' }}>
            <Button 
                variant="outlined" 
                startIcon={<ArrowBackIcon />} 
                onClick={() => navigate(`/paymentDrivers`)}
            >
              Volver
            </Button>
            <Button 
                variant="contained" 
                color="primary" 
                startIcon={<SaveIcon />} 
                onClick={handleSave}
                disabled={rates.length === 0}
            >
              Guardar cambios
            </Button>
          </Stack>

        </Stack>

        <Box sx={{ mt: 3 }}>
            <TextField
                fullWidth
                size="small"
                placeholder="Buscar conductor por nombre…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <SearchIcon color="action" />
                        </InputAdornment>
                    ),
                }}
                sx={{ maxWidth: 500 }}
            />
        </Box>
      </Paper>

      {fallo && <CargaFallida que="las tarifas" hayDatos={rates.length > 0} onReintentar={fetchMillas} />}

      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'var(--surface-3)' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)', width: 80 }}>#</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)' }}>Nombre del operador</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'var(--fg-muted)', width: 200 }} align="center">
                Tarifa ($/milla)
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {filteredRates.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">{fallo && rates.length === 0 ? 'Sin datos por mostrar.' : 'No se encontraron conductores.'}</Typography>
                    </TableCell>
                </TableRow>
            ) : (
                paginas.visibles.map((d, i) => (
                <TableRow key={d.driver_id} hover>
                    <TableCell>
                        <Typography variant="body2" color="text.secondary" fontWeight={600}>
                            {paginas.desde + i + 1}
                        </Typography>
                    </TableCell>
                    <TableCell>
                        <Stack direction="row" spacing={2} alignItems="center">
                            <PersonIcon color="action" />
                            <Typography variant="body1" fontWeight={500}>
                                {d.name}
                            </Typography>
                        </Stack>
                    </TableCell>

                    <TableCell align="center">
                        <TextField
                            size="small"
                            value={d.rate}
                            onChange={e => handleChange(d.driver_id, e.target.value)}
                            placeholder="0.00"
                            InputProps={{
                                startAdornment: <InputAdornment position="start"><Typography fontSize={14} fontWeight={600}>$</Typography></InputAdornment>,
                            }}
                            sx={{ 
                                width: "140px",
                                '& input': { textAlign: 'right', fontWeight: 600 }
                            }}
                        />
                    </TableCell>
                </TableRow>
                ))
            )}
          </TableBody>
        </Table>
        <Paginacion {...paginas.props} sinMarco />
      </Paper>
      
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
         <Button 
            variant="contained" 
            size="large"
            color="primary" 
            startIcon={<SaveIcon />} 
            onClick={handleSave}
            disabled={rates.length === 0}
            sx={{ px: 4, borderRadius: '8px' }}
        >
            Guardar todo
        </Button>
      </Box>

    </Container>
  );
};

export default MillasDriversTable;