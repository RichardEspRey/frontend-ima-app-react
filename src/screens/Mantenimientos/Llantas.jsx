import React, { useMemo, useState } from 'react';
import {
  Box, Stack, Typography, Tabs, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Button, Chip,
} from '@mui/material';
import TireRepairIcon from '@mui/icons-material/TireRepair';

import {
  PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, TABS_WRAPPER_SX, TAB_SX,
  HEADER_ROW_SX, HEADER_CELL_SX, TABLE_CONTAINER_SX, CELL_STRONG_SX, CELL_SX, CELL_MUTED_SX,
  GHOST_BTN_SX, CHIP_OK_SX, CHIP_WARN_SX, CHIP_DANGER_SX, SECTION_TITLE_SX,
} from '../../styles/estilosTabla';
import {
  CAMIONES_DUMMY, CAJAS_DUMMY, cambioMasAntiguo, estadoLlanta, diasDeUso,
  formatoFecha, formatoMillas, fechaHoy,
} from '../../components/Mantenimientos/Llantas/llantasData';
import { EsquemaLlantasModal } from '../../components/Mantenimientos/Llantas/EsquemaLlantasModal';

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };
const BOTON_FILA_SX = { ...GHOST_BTN_SX, px: 1.5, py: 0.4, fontSize: '0.78rem' };

const CHIP_ESTADO = {
  ok: { sx: CHIP_OK_SX, label: 'En rango' },
  alerta: { sx: CHIP_WARN_SX, label: 'Próxima' },
  critico: { sx: CHIP_DANGER_SX, label: 'Revisar' },
};

const TablaLlantas = ({ titulo, unidades, onVerEsquema }) => {
  const filas = useMemo(
    () => unidades
      .map((u) => ({ unidad: u, antiguo: cambioMasAntiguo(u) }))
      .sort((a, b) => a.antiguo.fecha.localeCompare(b.antiguo.fecha)),
    [unidades],
  );

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ ...SECTION_TITLE_SX, mb: 1.5 }}>{titulo}</Typography>
      <TableContainer component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
        <Table size="small" sx={{ minWidth: 820 }}>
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
            {filas.map(({ unidad, antiguo }) => {
              const estado = CHIP_ESTADO[estadoLlanta(antiguo.millas)];
              return (
                <TableRow key={unidad.id} hover>
                  <TableCell sx={{ ...CELL_STRONG_SX, fontWeight: 700 }}>{unidad.unidad}</TableCell>
                  <TableCell sx={CELL_SX}>Llanta L{antiguo.posicion}</TableCell>
                  <TableCell sx={{ ...CELL_MUTED_SX, ...NUMERO_SX }}>{formatoFecha(antiguo.fecha)}</TableCell>
                  <TableCell sx={{ ...CELL_MUTED_SX, ...NUMERO_SX, textAlign: 'right' }}>{diasDeUso(antiguo.fecha)}</TableCell>
                  <TableCell sx={{ ...CELL_STRONG_SX, ...NUMERO_SX, textAlign: 'right' }}>{formatoMillas(antiguo.millas)}</TableCell>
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
  const [tab, setTab] = useState('camiones');
  const [camiones, setCamiones] = useState(CAMIONES_DUMMY);
  const [cajas, setCajas] = useState(CAJAS_DUMMY);
  const [seleccionId, setSeleccionId] = useState(null);

  const unidades = tab === 'camiones' ? camiones : cajas;
  const unidadAbierta = [...camiones, ...cajas].find((u) => u.id === seleccionId) ?? null;

  // Dummy: el cambio solo vive en el estado local hasta que exista el endpoint.
  const registrarCambio = (unidad, posiciones) => {
    const setter = unidad.tipo === 'camion' ? setCamiones : setCajas;
    const hoy = fechaHoy();
    setter((lista) => lista.map((u) => {
      if (u.id !== unidad.id) return u;
      const llantas = { ...u.llantas };
      posiciones.forEach((p) => { llantas[p] = { fecha: hoy, millas: 0 }; });
      return { ...u, llantas };
    }));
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
          <Tab value="camiones" label="Camiones" sx={TAB_SX} />
          <Tab value="cajas" label="Cajas" sx={TAB_SX} />
        </Tabs>
      </Box>

      <TablaLlantas
        titulo={tab === 'camiones' ? 'Lista de llantas en camiones' : 'Lista de llantas en cajas'}
        unidades={unidades}
        onVerEsquema={(u) => setSeleccionId(u.id)}
      />

      <EsquemaLlantasModal
        open={Boolean(unidadAbierta)}
        unidad={unidadAbierta}
        onClose={() => setSeleccionId(null)}
        onRegistrarCambio={registrarCambio}
      />
    </Box>
  );
}
