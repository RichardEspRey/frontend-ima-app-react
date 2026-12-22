import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '../../../shared/ui/piezas';
import { History as HistoryIcon } from '../../../shared/ui/iconos';
import { INICIO_BITACORA, TABLA_RAIZ, agruparHistorial, useHistorial } from '../../../entities/audit';
import {
  CHIP_DANGER_SX, CHIP_INFO_SX, CHIP_OK_SX, COLOR, DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX, SECTION_LABEL_SX,
} from '../../../shared/ui';

const CHIP_OPERACION = { I: CHIP_OK_SX, U: CHIP_INFO_SX, D: CHIP_DANGER_SX };
const NOMBRE_OPERACION = { I: 'Alta', U: 'Cambio', D: 'Baja' };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const diaLargo = (dia) => {
  const [anio, mes, d] = String(dia).split('-').map(Number);
  return mes ? `${d} de ${MESES[mes - 1]} de ${anio}` : dia;
};

/**
 * Un renglón del historial: hora, qué pasó, quién, y sus campos o datos.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.e El renglón de `agruparHistorial`.
 * @returns {object} El renglón.
 */
function Entrada({ e }) {
  const [abierto, setAbierto] = useState(false);
  const chipSx = e.titulo.startsWith('Eliminó') ? CHIP_DANGER_SX : CHIP_OPERACION[e.operacion];
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '52px minmax(0, 1fr)', gap: 1.5, py: 1.5, borderTop: `1px solid ${COLOR.RELLENO}`, '&:first-of-type': { borderTop: 'none' } }}>
      <Typography variant="caption" color={COLOR.TENUE} fontWeight={600} sx={{ pt: 0.25, fontVariantNumeric: 'tabular-nums' }}>{e.hora}</Typography>
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <Chip size="small" label={e.titulo.startsWith('Eliminó') ? 'Eliminado' : NOMBRE_OPERACION[e.operacion]} sx={chipSx} />
          <Typography variant="body2" fontWeight={600} color={COLOR.TINTA}>{e.titulo}</Typography>
          <Typography variant="caption" color={COLOR.APAGADO}>· {e.autor}</Typography>
        </Stack>
        {e.campos.length > 0 && (
          <Box component="dl" sx={{ m: 0, mt: 0.75, display: 'grid', gridTemplateColumns: 'minmax(110px, max-content) minmax(0, 1fr)', columnGap: 1.5, rowGap: 0.5 }}>
            {e.campos.map((c) => (
              <Box key={c.campo} sx={{ display: 'contents' }}>
                <Typography component="dt" variant="caption" color={COLOR.APAGADO} fontWeight={600}>{c.etiqueta}</Typography>
                <Typography component="dd" variant="caption" sx={{ m: 0, wordBreak: 'break-word' }}>
                  <Box component="span" sx={{ color: COLOR.PELIGRO, textDecoration: 'line-through', textDecorationColor: COLOR.PELIGRO_BORDE }}>{c.antes}</Box>
                  <Box component="span" sx={{ color: COLOR.TENUE, mx: 0.75 }}>→</Box>
                  <Box component="span" sx={{ color: COLOR.EXITO, fontWeight: 600 }}>{c.despues}</Box>
                </Typography>
              </Box>
            ))}
          </Box>
        )}
        {e.datos.length > 0 && (
          <>
            <Button size="small" onClick={() => setAbierto((a) => !a)} sx={{ textTransform: 'none', fontWeight: 600, px: 0, minWidth: 0, mt: 0.25 }}>
              {abierto ? 'Ocultar datos' : `Ver datos (${e.datos.length})`}
            </Button>
            <Collapse in={abierto} unmountOnExit>
              <Box component="dl" sx={{ m: 0, mt: 0.5, display: 'grid', gridTemplateColumns: 'minmax(110px, max-content) minmax(0, 1fr)', columnGap: 1.5, rowGap: 0.5 }}>
                {e.datos.map((d) => (
                  <Box key={d.campo} sx={{ display: 'contents' }}>
                    <Typography component="dt" variant="caption" color={COLOR.APAGADO} fontWeight={600}>{d.etiqueta}</Typography>
                    <Typography component="dd" variant="caption" color={COLOR.TEXTO} sx={{ m: 0, wordBreak: 'break-word' }}>{d.valor}</Typography>
                  </Box>
                ))}
              </Box>
            </Collapse>
          </>
        )}
      </Box>
    </Box>
  );
}

/**
 * La ventana de historial de un gasto, un viaje o un operador.
 *
 * @param {object} props Propiedades del componente.
 * @param {(string|null)} props.entidad Un valor de `ENTIDAD_HISTORIAL`; sin ella está cerrada.
 * @param {(string|number)} props.id El registro.
 * @param {string} props.titulo Cómo se llama el registro, por ejemplo «Gasto #2213».
 * @param {Function} props.onClose Cierra la ventana.
 * @returns {object} La ventana.
 */
export function HistorialDialog({ entidad, id, titulo, onClose }) {
  const abierto = Boolean(entidad && id);
  const { data, isLoading, error } = useHistorial(abierto ? entidad : null, id);
  const grupos = useMemo(() => agruparHistorial(data?.cambios ?? [], { raiz: TABLA_RAIZ[entidad] }), [data, entidad]);
  const estado = { cargando: isLoading, error: error?.message ?? '', grupos, recortado: Boolean(data?.recortado), total: data?.cambios?.length ?? 0 };

  return (
    <Dialog open={abierto} onClose={onClose} fullWidth maxWidth="md" PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <HistoryIcon sx={{ color: COLOR.APAGADO }} />
          <Box>
            <Typography variant="h6" fontWeight={650} color={COLOR.TINTA}>Historial · {titulo}</Typography>
            <Typography variant="body2" color={COLOR.APAGADO}>
              Todo lo que se ha guardado, con quién y cuándo. La bitácora registra desde el {INICIO_BITACORA}.
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        {estado.cargando ? (
          <Stack alignItems="center" sx={{ py: 6 }}><CircularProgress size={28} /></Stack>
        ) : estado.error ? (
          <Typography color={COLOR.PELIGRO} variant="body2">{estado.error}</Typography>
        ) : estado.grupos.length === 0 ? (
          <Typography color={COLOR.TENUE} variant="body2" sx={{ py: 4, textAlign: 'center' }}>
            No hay cambios registrados desde el {INICIO_BITACORA}.
          </Typography>
        ) : (
          <Stack spacing={2.5}>
            {estado.recortado && (
              <Typography variant="caption" color={COLOR.AVISO}>Se muestran los {estado.total} cambios más recientes.</Typography>
            )}
            {estado.grupos.map((g) => (
              <Box key={g.dia}>
                <Typography variant="overline" sx={SECTION_LABEL_SX}>{diaLargo(g.dia)}</Typography>
                <Box sx={{ mt: 0.5, bgcolor: COLOR.BLANCO, border: `1px solid ${COLOR.BORDE}`, borderRadius: 2, px: 2 }}>
                  {g.entradas.map((e) => <Entrada key={e.id} e={e} />)}
                </Box>
              </Box>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onClose} sx={GHOST_BTN_SX}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
}

