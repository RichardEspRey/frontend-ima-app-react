import { useEffect, useState } from 'react';
import {
  Box, Button, Chip, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography,
} from '@/components/ui/piezas';
import { History as HistoryIcon } from './ui/iconos';
import { historialDe } from '../services/bitacora';
import { INICIO_BITACORA, TABLA_RAIZ, agruparHistorial } from '../utils/historial';
import {
  CHIP_DANGER_SX, CHIP_INFO_SX, CHIP_OK_SX, DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX, SECTION_LABEL_SX,
} from '../styles/estilosTabla';
import { mensajeDeError } from '../utils/errores';
import { LineasCargando } from '@/components/ui/cargando';
import { Estado, Suelto } from '@/components/ui/estado';

const NOMBRE_OPERACION = { I: 'Alta', U: 'Cambio', D: 'Baja' };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const diaLargo = (dia) => {
  const [anio, mes, d] = String(dia).split('-').map(Number);
  return mes ? `${d} de ${MESES[mes - 1]} de ${anio}` : dia;
};

const Entrada = ({ e }) => {
  const [abierto, setAbierto] = useState(false);
  const elimino = e.titulo.startsWith('Eliminó');
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '52px minmax(0, 1fr)', gap: 1.5, py: 1.5, borderTop: '1px solid var(--line)', '&:first-of-type': { borderTop: 'none' } }}>
      <Typography variant="caption" color="var(--fg-subtle)" fontWeight={600} sx={{ pt: 0.25, fontVariantNumeric: 'tabular-nums' }}>{e.hora}</Typography>
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          {elimino || e.operacion === 'D'
            ? <Estado forma="cancelado">{elimino ? 'Eliminado' : NOMBRE_OPERACION.D}</Estado>
            : <Suelto tenue>{NOMBRE_OPERACION[e.operacion]}</Suelto>}
          <Typography variant="body2" fontWeight={600} color="var(--fg)">{e.titulo}</Typography>
          <Typography variant="caption" color="var(--fg-subtle)">· {e.autor}</Typography>
        </Stack>
        {e.campos.length > 0 && (
          <Box component="dl" sx={{ m: 0, mt: 0.75, display: 'grid', gridTemplateColumns: 'minmax(110px, max-content) minmax(0, 1fr)', columnGap: 1.5, rowGap: 0.5 }}>
            {e.campos.map((c) => (
              <Box key={c.campo} sx={{ display: 'contents' }}>
                <Typography component="dt" variant="caption" color="var(--fg-subtle)" fontWeight={600}>{c.etiqueta}</Typography>
                <Typography component="dd" variant="caption" sx={{ m: 0, wordBreak: 'break-word' }}>
                  <Box component="span" sx={{ color: 'var(--red-700)', textDecoration: 'line-through', textDecorationColor: 'var(--red-300)' }}>{c.antes}</Box>
                  <Box component="span" sx={{ color: 'var(--fg-subtle)', mx: 0.75 }}>→</Box>
                  <Box component="span" sx={{ color: 'var(--green-700)', fontWeight: 600 }}>{c.despues}</Box>
                </Typography>
              </Box>
            ))}
          </Box>
        )}
        {e.datos.length > 0 && (
          <>
            <Button size="small" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)} sx={{ textTransform: 'none', fontWeight: 600, px: 0, minWidth: 0, mt: 0.25 }}>
              {abierto ? 'Ocultar datos' : `Ver datos (${e.datos.length})`}
            </Button>
            <Collapse in={abierto} unmountOnExit>
              <Box component="dl" sx={{ m: 0, mt: 0.5, display: 'grid', gridTemplateColumns: 'minmax(110px, max-content) minmax(0, 1fr)', columnGap: 1.5, rowGap: 0.5 }}>
                {e.datos.map((d) => (
                  <Box key={d.campo} sx={{ display: 'contents' }}>
                    <Typography component="dt" variant="caption" color="var(--fg-subtle)" fontWeight={600}>{d.etiqueta}</Typography>
                    <Typography component="dd" variant="caption" color="var(--fg-2)" sx={{ m: 0, wordBreak: 'break-word' }}>{d.valor}</Typography>
                  </Box>
                ))}
              </Box>
            </Collapse>
          </>
        )}
      </Box>
    </Box>
  );
};

const HistorialDialog = ({ entidad, id, titulo, onClose }) => {
  const abierto = Boolean(entidad && id);
  const [estado, setEstado] = useState({ cargando: true, error: '', grupos: [], recortado: false, total: 0 });

  useEffect(() => {
    if (!abierto) return undefined;
    let vigente = true;
    setEstado({ cargando: true, error: '', grupos: [], recortado: false, total: 0 });
    historialDe(entidad, id)
      .then(({ cambios, recortado }) => {
        if (!vigente) return;
        setEstado({ cargando: false, error: '', grupos: agruparHistorial(cambios, { raiz: TABLA_RAIZ[entidad] }), recortado, total: cambios.length });
      })
      .catch((err) => { if (vigente) setEstado({ cargando: false, error: mensajeDeError(err), grupos: [], recortado: false, total: 0 }); });
    return () => { vigente = false; };
  }, [abierto, entidad, id]);

  return (
    <Dialog open={abierto} onClose={onClose} fullWidth maxWidth="md" PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <HistoryIcon sx={{ color: 'var(--fg-subtle)' }} />
          <Box>
            <Typography variant="h6" fontWeight={650} color="var(--fg)">Historial · {titulo}</Typography>
            <Typography variant="body2" color="var(--fg-subtle)">
              Cambios registrados desde el {INICIO_BITACORA}.
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        {estado.cargando ? (
          <LineasCargando filas={6} />
        ) : estado.error ? (
          <Typography color="var(--red-700)" variant="body2">{estado.error}</Typography>
        ) : estado.grupos.length === 0 ? (
          <Typography color="var(--fg-subtle)" variant="body2" sx={{ py: 4, textAlign: 'center' }}>
            No hay cambios registrados desde el {INICIO_BITACORA}.
          </Typography>
        ) : (
          <Stack spacing={2.5}>
            {estado.recortado && (
              <Typography variant="caption" color="var(--amber-700)">Se muestran los {estado.total} cambios más recientes.</Typography>
            )}
            {estado.grupos.map((g) => (
              <Box key={g.dia}>
                <Typography variant="overline" sx={SECTION_LABEL_SX}>{diaLargo(g.dia)}</Typography>
                <Box sx={{ mt: 0.5, bgcolor: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 2, px: 2 }}>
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
};

export default HistorialDialog;
