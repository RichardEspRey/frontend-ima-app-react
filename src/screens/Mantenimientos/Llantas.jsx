import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box, Typography, Tabs, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Button, Chip,
} from '@/components/ui/piezas';
import { TireRepairOutlined as TireRepairIcon } from '@/components/ui/iconos';
import { PantallaCargando } from '@/components/ui/cargando';
import { CargaFallida } from '@/components/ui/cargaFallida';

import {
  PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, TABS_WRAPPER_SX, TAB_SX,
  HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX, CELL_STRONG_SX, CELL_SX, CELL_MUTED_SX,
  GHOST_BTN_SX, CHIP_OK_SX, CHIP_WARN_SX, CHIP_DANGER_SX, CHIP_NEUTRO_SX, SECTION_TITLE_SX,
} from '../../styles/estilosTabla';
import {
  cambioMasAntiguo, estadoLlanta, diasDeUso, formatoFecha, formatoMillas, posicionesSinRegistro,
} from '../../components/Mantenimientos/Llantas/llantasData';
import { EsquemaLlantasModal } from '../../components/Mantenimientos/Llantas/EsquemaLlantasModal';
import { obtenerLlantas, registrarCambioLlantas } from '../../services/llantas';
import { useAuthStore } from '../../store/useAuthStore';

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };
const BOTON_FILA_SX = { ...GHOST_BTN_SX, px: 1.5, py: 0.4, fontSize: '0.78rem' };

const CHIP_ESTADO = {
  ok: { sx: CHIP_OK_SX, label: 'En rango' },
  alerta: { sx: CHIP_WARN_SX, label: 'Próxima' },
  critico: { sx: CHIP_DANGER_SX, label: 'Revisar' },
  sinMillas: { sx: CHIP_NEUTRO_SX, label: 'Sin millas' },
  sinRegistro: { sx: CHIP_NEUTRO_SX, label: 'Sin registro' },
};

const TITULOS = { camion: 'Lista de llantas en camiones', caja: 'Lista de llantas en cajas' };
const VACIO = '—';

const TablaLlantas = ({ titulo, unidades, onVerEsquema }) => {
  // Primero las unidades con llantas sin registro y luego por el cambio más antiguo.
  const filas = useMemo(
    () => unidades
      .map((u) => ({ unidad: u, antiguo: cambioMasAntiguo(u), faltan: posicionesSinRegistro(u).length }))
      .sort((a, b) => (b.faltan > 0) - (a.faltan > 0)
        || (a.antiguo?.fecha ?? '').localeCompare(b.antiguo?.fecha ?? '')),
    [unidades],
  );

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ ...SECTION_TITLE_SX, mb: 1.5 }}>{titulo}</Typography>
      <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table size="small" sx={{ minWidth: 860 }}>
          <TableHead>
            <TableRow sx={HEADER_ROW_SX}>
              <TableCell sx={HEADER_CELL_SX}>Unidad</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Cambio más antiguo</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Fecha</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Días de uso</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'right' }}>Millas</TableCell>
              <TableCell sx={HEADER_CELL_SX}>Estado</TableCell>
              <TableCell sx={{ ...HEADER_CELL_SX, textAlign: 'center' }}>Esquema</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filas.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} sx={{ ...CELL_MUTED_SX, textAlign: 'center', py: 4 }}>No hay unidades activas.</TableCell>
              </TableRow>
            )}
            {filas.map(({ unidad, antiguo, faltan }) => {
              const estado = CHIP_ESTADO[estadoLlanta(antiguo)];
              return (
                <TableRow key={unidad.id} hover>
                  <TableCell sx={{ ...CELL_STRONG_SX, fontWeight: 700 }}>{unidad.unidad}</TableCell>
                  <TableCell sx={CELL_SX}>
                    {antiguo ? `Llanta L${antiguo.posicion}` : VACIO}
                    {faltan > 0 && (
                      <Chip label={`${faltan} sin registro`} sx={{ ...CHIP_NEUTRO_SX, ml: 1 }} />
                    )}
                  </TableCell>
                  <TableCell sx={{ ...CELL_MUTED_SX, ...NUMERO_SX }}>{antiguo ? formatoFecha(antiguo.fecha) : VACIO}</TableCell>
                  <TableCell sx={{ ...CELL_MUTED_SX, ...NUMERO_SX, textAlign: 'right' }}>{antiguo ? diasDeUso(antiguo.fecha) : VACIO}</TableCell>
                  <TableCell sx={{ ...CELL_STRONG_SX, ...NUMERO_SX, textAlign: 'right' }}>{antiguo ? formatoMillas(antiguo.millas) : VACIO}</TableCell>
                  <TableCell><Chip label={estado.label} sx={estado.sx} /></TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    <Button variant="outlined" startIcon={<TireRepairIcon fontSize="small" />} onClick={() => onVerEsquema(unidad)} sx={BOTON_FILA_SX}>
                      Ver esquema de llantas
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default function Llantas() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState('camion');
  const [datos, setDatos] = useState({ camion: null, caja: null });
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [seleccionId, setSeleccionId] = useState(null);

  const cargar = useCallback(async (tipo) => {
    setCargando(true);
    try {
      const lista = await obtenerLlantas(tipo);
      setDatos((d) => ({ ...d, [tipo]: lista }));
      setFallo(false);
    } catch (e) {
      console.error('Error al cargar las llantas:', e);
      setFallo(true);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(tab); }, [tab, cargar]);

  const unidades = datos[tab];
  const unidadAbierta = unidades?.find((u) => u.id === seleccionId) ?? null;

  // Lanza el error para que el modal lo muestre y conserve la selección.
  const registrarCambio = async (cambio) => {
    await registrarCambioLlantas({ ...cambio, usuarioId: user?.id });
    await cargar(cambio.unidad.tipo);
  };

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Box mb={4}>
        <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Mantenimiento · Llantas</Typography>
        <Typography variant="h4" fontWeight={800} color="#0f172a" letterSpacing="-0.02em" sx={PAGE_TITLE_SX}>
          Control de Llantas
        </Typography>
        <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
          Fecha y millas recorridas desde el último cambio de cada llanta.
        </Typography>
      </Box>

      <Box sx={TABS_WRAPPER_SX}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} TabIndicatorProps={{ style: { display: 'none' } }} sx={{ minHeight: 36 }}>
          <Tab value="camion" label="Camiones" sx={TAB_SX} />
          <Tab value="caja" label="Cajas" sx={TAB_SX} />
        </Tabs>
      </Box>

      {fallo && (
        <CargaFallida que="las llantas" hayDatos={Boolean(unidades?.length)} cargando={cargando} onReintentar={() => cargar(tab)} />
      )}

      {!unidades && cargando ? (
        <PantallaCargando />
      ) : unidades ? (
        <TablaLlantas titulo={TITULOS[tab]} unidades={unidades} onVerEsquema={(u) => setSeleccionId(u.id)} />
      ) : null}

      <EsquemaLlantasModal
        open={Boolean(unidadAbierta)}
        unidad={unidadAbierta}
        onClose={() => setSeleccionId(null)}
        onRegistrarCambio={registrarCambio}
      />
    </Box>
  );
}
