import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TextField,
  Box,
  Typography,
  Button,
  InputAdornment,
  Stack,
  Container,
} from "../../shared/ui/piezas";
import { useNavigate } from 'react-router-dom';

import {
  Save as SaveIcon,
  ArrowBack as ArrowBackIcon,
  Search as SearchIcon,
  Person as PersonIcon,
  AttachMoney as AttachMoneyIcon,
} from "../../shared/ui/iconos";
import { COLOR } from '../../shared/ui/tokens';
import { AvisoCarga, SIN_DATOS, PantallaEsqueleto, notify } from '../../shared/ui';
import { mensajeDeError } from '../../shared/api';
import { guardarTarifasConductor, obtenerTarifasConductor } from '../../entities/finance';
import { Paginacion, usePaginacion } from "../../shared/ui";

/**
 * Tarifa por milla de cada conductor.
 *
 * @returns {object} La pantalla.
 */
const TarifasConductorPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(null);
  const [rates, setRates] = useState([]);
  const [search, setSearch] = useState("");

  const fetchMillas = useCallback(async () => {
    try {
      const filas = await obtenerTarifasConductor();
      setRates(filas.map(d => ({
        driver_id: d.driver_id,
        name: d.nombre,
        rate: d.valor_milla ?? ""
      })));
      setFallo(null);
    } catch (err) {
      console.error("Error cargando millas:", err);
      setFallo(err);
    } finally {
      setLoading(false);
    }
  }, []);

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

    notify.cargando();

    try {
      await guardarTarifasConductor(payload);
      notify.exito("Tarifas actualizadas");
    } catch (err) {
      notify.error(mensajeDeError(err));
    }
  };

  const filteredRates = useMemo(() => {
    if (!search) return rates;
    const q = search.toLowerCase();
    return rates.filter(r => r.name.toLowerCase().includes(q));
  }, [rates, search]);

  const paginas = usePaginacion(filteredRates, { reiniciarCon: search });

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <PantallaEsqueleto columnas={5} />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" disableGutters>
      
      <Paper elevation={2} sx={{ p: 3, mb: 3, borderRadius: 2 }}>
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

      <AvisoCarga error={fallo} que="las tarifas" hayDatos={rates.length > 0} onReintentar={fetchMillas} />

      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Table>
          <TableHead sx={{ bgcolor: COLOR.LIENZO }}>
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
                        <Typography color="text.secondary">{fallo && rates.length === 0 ? SIN_DATOS : 'No se encontraron conductores.'}</Typography>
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
        <Paginacion {...paginas.props} sinMarco soloSiHaceFalta />
      </Paper>
      
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
         <Button 
            variant="contained" 
            size="large"
            color="primary" 
            startIcon={<SaveIcon />} 
            onClick={handleSave}
            sx={{ px: 4, borderRadius: 3 }}
        >
            Guardar todo
        </Button>
      </Box>

    </Container>
  );
};

export default TarifasConductorPage;