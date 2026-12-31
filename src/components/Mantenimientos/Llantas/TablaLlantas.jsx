import { Button, Chip, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@/components/ui/piezas';
import { FilasCargando } from '@/components/ui/cargando';
import { TireRepairOutlined as LlantaIcon } from '../../ui/iconos';
import {
  CELL_MUTED_SX, CELL_STRONG_SX, CELL_SX, CHIP_DANGER_SX, CHIP_NEUTRO_SX, CHIP_OK_SX, CHIP_WARN_SX, GHOST_BTN_SX, HEADER_CELL_SX, HEADER_ROW_SX, TABLE_CONTAINER_SX,
} from '../../../styles/estilosTabla';
import { contar } from '../../../utils/plural';
import { usePaginacion } from '@/hooks/usePaginacion';
import { Paginacion } from '@/components/ui/paginacion';
import { diasDeUso, formatoFecha, formatoMillas } from '../../../utils/llantas';
import { Estado } from '@/components/ui/estado';

const NUMERO_SX = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };
const BOTON_FILA_SX = { ...GHOST_BTN_SX, px: 1.5, py: 0.4, fontSize: '0.78rem' };

const ESTADOS = {
  ok: { forma: 'bien', texto: () => 'En rango' },
  alerta: { forma: 'alerta', texto: (n) => contar(n, 'próxima a cambio', 'próximas a cambio') },
  critico: { forma: 'error', texto: (n) => `${n} por cambiar` },
  'sin-dato': { forma: 'espera', texto: (n) => `${n} sin registro` },
};

const COLUMNAS = [
  ['Unidad'], ['Cambio más antiguo'], ['Fecha'], ['Días de uso', 'right'], ['Millas', 'right'], ['Estado de las llantas'], ['Acciones', 'right'],
];

export const TablaLlantas = ({ filas, cargando, fallo, onVerEsquema }) => {
  const paginas = usePaginacion(filas);
  return (
  <>
  <TableContainer fijarUltima component={Paper} elevation={0} sx={TABLE_CONTAINER_SX}>
    <Table size="small" sx={{ minWidth: 820 }}>
      <TableHead>
        <TableRow sx={HEADER_ROW_SX}>
          {COLUMNAS.map(([titulo, textAlign]) => <TableCell key={titulo} sx={{ ...HEADER_CELL_SX, textAlign }}>{titulo}</TableCell>)}
        </TableRow>
      </TableHead>
      <TableBody>
        {cargando && filas.length === 0 && <FilasCargando columnas={COLUMNAS.length} />}
        {!cargando && filas.length === 0 && (
          <TableRow>
            <TableCell colSpan={COLUMNAS.length} align="center" sx={{ py: 6 }}>
              <Typography variant="body2" color="var(--fg-subtle)">{fallo ? 'Sin datos por mostrar.' : 'No hay unidades registradas.'}</Typography>
            </TableCell>
          </TableRow>
        )}
        {paginas.visibles.map(({ unidad, antiguo, estado, cantidad }) => (
          <TableRow key={unidad.id} hover>
            <TableCell sx={CELL_STRONG_SX}>{unidad.unidad}</TableCell>
            <TableCell sx={CELL_SX}>{antiguo ? `Llanta L${antiguo.posicion}` : '—'}</TableCell>
            <TableCell sx={{ ...CELL_MUTED_SX, ...NUMERO_SX }}>{formatoFecha(antiguo?.fecha)}</TableCell>
            <TableCell sx={{ ...CELL_MUTED_SX, ...NUMERO_SX, textAlign: 'right' }}>{diasDeUso(antiguo?.fecha) ?? '—'}</TableCell>
            <TableCell sx={{ ...CELL_STRONG_SX, ...NUMERO_SX, textAlign: 'right' }}>{formatoMillas(antiguo?.millas)}</TableCell>
            <TableCell><Estado forma={ESTADOS[estado].forma}>{ESTADOS[estado].texto(cantidad)}</Estado></TableCell>
            <TableCell sx={{ textAlign: 'right' }}>
              <Button variant="outlined" startIcon={<LlantaIcon fontSize="small" />} onClick={() => onVerEsquema(unidad.id)} sx={BOTON_FILA_SX}>Ver esquema</Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
  <Paginacion {...paginas.props} />
  </>
  );
};
