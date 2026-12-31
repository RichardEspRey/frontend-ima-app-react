import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from 'react-router-dom';
import { puedeVerRuta } from '../utils/accesoRutas';
import { esAdmin } from '../utils/bajaUsuarios';
import { useAuthStore } from '../store/useAuthStore';
import {
  Box, Paper, Typography, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Chip, Stack, Tooltip,
} from "@/components/ui/piezas";
import { ArrowBack as ArrowBackIcon, InfoOutlined as InfoOutlinedIcon } from '../components/ui/iconos';
import {
  PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX,
  CELL_STRONG_SX, CHIP_OK_SX, CHIP_WARN_SX, CHIP_DANGER_SX, CHIP_NEUTRO_SX, GHOST_BTN_SX,
} from '../styles/estilosTabla';
import { CargaFallida } from '@/components/ui/cargaFallida';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';
import { FilasCargando } from '@/components/ui/cargando';
import { Estado, Suelto } from '@/components/ui/estado';

const apiHost = import.meta.env.VITE_API_HOST;

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };

const RENDIMIENTO = {
  bueno: { forma: 'bien', texto: 'var(--green-700)' },
  regular: { forma: 'alerta', texto: 'var(--amber-700)' },
  malo: { forma: 'error', texto: 'var(--red-700)' },
  sinDato: { forma: 'espera', texto: 'var(--fg-subtle)' },
};

const rendimientoDe = (mpg) => {
  if (!mpg || mpg === 0) return RENDIMIENTO.sinDato;
  if (mpg > 5.5) return RENDIMIENTO.bueno;
  if (mpg >= 4.5) return RENDIMIENTO.regular;
  return RENDIMIENTO.malo;
};

export default function Autonomia() {
  const navigate = useNavigate();
  const { user, userPermissions } = useAuthStore();
  const vePreventivos = puedeVerRuta('/afinaciones', { esAdmin: esAdmin(user), permisos: userPermissions });
  const [trucks, setTrucks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fallo, setFallo] = useState(false);

  const fetchAutonomia = useCallback(async () => {
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('op', 'get_truck_autonomy');

      const res = await fetch(`${apiHost}/autonomia.php`, { method: 'POST', body: fd });
      const json = await res.json();

      if (json.status === 'success' && Array.isArray(json.data)) {
        setTrucks(json.data);
        setFallo(false);
      } else {
        setFallo(true);
        console.warn("No data or error:", json);
      }
    } catch (err) { console.error('Error al cargar la autonomía:', err); setFallo(true); } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAutonomia();
  }, [fetchAutonomia]);

  const paginas = usePaginacion(trucks);
  return (
    <Box sx={PAGE_SHELL_SX}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" mb={4} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Mantenimientos · Preventivos</Typography>
          <Stack direction="row" alignItems="center" spacing={1} sx={PAGE_TITLE_SX}>
            <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" letterSpacing="-0.02em">
              Autonomía (MPG)
            </Typography>
            <Tooltip title="Cálculo basado en las últimas 5 cargas mayores a 100 galones. Autonomía = Distancia / Galones.">
              <InfoOutlinedIcon sx={{ color: 'var(--fg-subtle)', cursor: 'help', fontSize: 20 }} />
            </Tooltip>
          </Stack>
          <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
            Rendimiento de cada camión en sus últimas cinco cargas de diesel.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center">
          <Suelto tenue>{trucks.length} unidades</Suelto>
          <Estado forma="error">{'< 4.5 bajo'}</Estado>
          <Estado forma="alerta">4.5 – 5.5 regular</Estado>
          <Estado forma="bien">{'> 5.5 bueno'}</Estado>
          {vePreventivos && (
            <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/afinaciones')} sx={GHOST_BTN_SX}>
              Volver a preventivos
            </Button>
          )}
        </Stack>
      </Stack>

      {fallo && <CargaFallida que="los datos de autonomía" hayDatos={trucks.length > 0} cargando={loading} onReintentar={fetchAutonomia} />}

      <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table size="small" sx={{ minWidth: 900 }}>
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={{ ...HEADER_CELL_SX, width: 150 }}>Camión</TableCell>
              {[1, 2, 3, 4, 5].map(num => (
                <TableCell key={num} sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>
                  Registro {num}
                </TableCell>
              ))}
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center', width: 140, color: 'var(--fg)' }}>
                Promedio
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <FilasCargando columnas={7} />
            ) : trucks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                  <Typography variant="body2" color="var(--fg-subtle)">
                    {fallo ? 'Sin datos por mostrar.' : 'No hay suficientes cargas de más de 100 galones para calcular la autonomía.'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginas.visibles.map((truck) => {
                const promedio = rendimientoDe(truck.promedio);
                return (
                  <TableRow key={truck.truck_id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={CELL_STRONG_SX}>{truck.unidad}</Typography>
                      <Typography variant="caption" color="var(--fg-subtle)" sx={{ fontFamily: 'monospace' }}>
                        {truck.placa}
                      </Typography>
                    </TableCell>

                    {truck.registros.map((reg, idx) => (
                      <TableCell key={idx} align="center">
                        {reg ? (
                          <Box>
                            <Typography variant="body2" fontWeight={600} color={rendimientoDe(reg.mpg).texto} sx={NUMERO_SX}>
                              {reg.mpg.toFixed(2)}
                            </Typography>
                            <Typography variant="caption" display="block" color="var(--fg-subtle)" sx={{ lineHeight: 1.2, ...NUMERO_SX }}>
                              {reg.galones.toFixed(0)} gal
                            </Typography>
                            <Typography variant="caption" display="block" color="var(--fg-subtle)" fontSize={10}>
                              {new Date(reg.fecha).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </Typography>
                          </Box>
                        ) : (
                          <Typography variant="caption" color="var(--fg-subtle)">—</Typography>
                        )}
                      </TableCell>
                    ))}

                    <TableCell align="center" sx={{ bgcolor: 'var(--surface-2)' }}>
                      <Estado forma={promedio.forma} className="tabular-nums">{truck.promedio.toFixed(2)} MPG</Estado>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Paginacion {...paginas.props} />
    </Box>
  );
}
