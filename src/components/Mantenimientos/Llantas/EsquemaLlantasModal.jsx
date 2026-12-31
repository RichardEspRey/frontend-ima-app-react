import { useState } from 'react';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, TextField,
  ToggleButton, ToggleButtonGroup, Typography,
} from '@/components/ui/piezas';
import { Close as CloseIcon, SwapHoriz as SwapHorizIcon } from '../../ui/iconos';
import {
  CHIP_INFO_SX, DARK_BTN_SX, DIALOG_ACTIONS_SX, DIALOG_CONTENT_SX, DIALOG_PAPER_SX, DIALOG_TITLE_SX, GHOST_BTN_SX, ICON_BTN_SX,
} from '../../../styles/estilosTabla';
import { fechaISOLocal } from '../../../utils/fechas';
import { ESQUEMAS, TIPOS_CAMBIO, grupoDeLlanta } from '../../../utils/llantas';
import { EsquemaLlantas } from './EsquemaLlantas';

const ETIQUETA_TIPO = Object.fromEntries(TIPOS_CAMBIO.map((t) => [t.valor, t.etiqueta]));

const Posiciones = ({ posiciones }) => (
  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
    {posiciones.map((p) => <Chip key={p} label={`L${p}`} sx={CHIP_INFO_SX} />)}
  </Stack>
);

// Datos del cambio: fecha (hoy, editable), número de llantas (automático),
// marca, proveedor y comentarios. Se monta al abrirse, así empieza limpio.
const FormularioCambio = ({ unidad, tipoCambio, posiciones, guardando, onCancelar, onGuardar }) => {
  const hoy = fechaISOLocal();
  const [form, setForm] = useState({ fecha: hoy, marca: '', proveedor: '', comentarios: '' });
  const [intentado, setIntentado] = useState(false);

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));
  const errores = {
    fecha: !form.fecha ? 'Indica la fecha' : form.fecha > hoy ? 'No puede ser una fecha futura' : '',
    marca: form.marca.trim() ? '' : 'Escribe la marca',
    proveedor: form.proveedor.trim() ? '' : 'Escribe el proveedor',
  };
  const error = (campo) => ({ error: intentado && Boolean(errores[campo]), helperText: intentado ? errores[campo] : '' });

  const guardar = () => {
    setIntentado(true);
    if (Object.values(errores).some(Boolean)) return;
    onGuardar({ fecha: form.fecha, marca: form.marca.trim(), proveedor: form.proveedor.trim(), comentarios: form.comentarios.trim() });
  };

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="h6" component="span" fontWeight={650} color="var(--fg)">Registrar cambio · {ETIQUETA_TIPO[tipoCambio]}</Typography>
        <Typography variant="body2" color="var(--fg-muted)">{ESQUEMAS[unidad.tipo].nombre} {unidad.unidad}</Typography>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        <Stack spacing={2.5}>
          <Posiciones posiciones={posiciones} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Fecha del cambio" type="date" value={form.fecha} onChange={cambiar('fecha')} inputProps={{ max: hoy }} fullWidth size="small" required disabled={guardando} {...error('fecha')} />
            <TextField label="Número de llantas" value={posiciones.length} fullWidth size="small" InputProps={{ readOnly: true }} helperText="Automático según la selección" />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Marca" value={form.marca} onChange={cambiar('marca')} fullWidth size="small" required autoFocus disabled={guardando} inputProps={{ maxLength: 100 }} {...error('marca')} />
            <TextField label="Proveedor" value={form.proveedor} onChange={cambiar('proveedor')} fullWidth size="small" required disabled={guardando} inputProps={{ maxLength: 150 }} {...error('proveedor')} />
          </Stack>
          <TextField label="Comentarios" value={form.comentarios} onChange={cambiar('comentarios')} fullWidth size="small" multiline minRows={3} disabled={guardando} />
        </Stack>
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onCancelar} disabled={guardando} sx={GHOST_BTN_SX}>Regresar</Button>
        <Button variant="contained" onClick={guardar} loading={guardando} textoCargando="Guardando…" sx={DARK_BTN_SX}>Guardar cambio</Button>
      </DialogActions>
    </>
  );
};

const Contenido = ({ unidad, guardando, onCerrar, onRegistrar }) => {
  const [modoCambio, setModoCambio] = useState(false);
  const [tipoCambio, setTipoCambio] = useState('llanta');
  const [seleccion, setSeleccion] = useState([]);
  const [enFormulario, setEnFormulario] = useState(false);

  // Un cambio es una sola llanta, un solo yoyo o un solo eje: tocar otra llanta
  // reemplaza la selección; tocar una ya marcada la quita.
  const alternar = (p) => setSeleccion((s) => (s.includes(p) ? [] : grupoDeLlanta(unidad.tipo, tipoCambio, p)));

  const elegirTipo = (_, valor) => {
    if (!valor) return;
    setTipoCambio(valor);
    setSeleccion([]);
  };

  const terminar = () => {
    setModoCambio(false);
    setTipoCambio('llanta');
    setSeleccion([]);
    setEnFormulario(false);
  };

  const guardar = async (datos) => {
    if (await onRegistrar({ unidad, tipoCambio, posiciones: seleccion, ...datos })) terminar();
  };

  if (enFormulario) {
    return (
      <FormularioCambio
        unidad={unidad}
        tipoCambio={tipoCambio}
        posiciones={seleccion}
        guardando={guardando}
        onCancelar={() => setEnFormulario(false)}
        onGuardar={guardar}
      />
    );
  }

  return (
    <>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" component="span" fontWeight={650} color="var(--fg)">{ESQUEMAS[unidad.tipo].nombre} {unidad.unidad}</Typography>
            <Typography variant="body2" color="var(--fg-muted)">Esquema de llantas</Typography>
          </Box>
          <IconButton aria-label="Cerrar" onClick={onCerrar} disabled={guardando} size="small" sx={ICON_BTN_SX}><CloseIcon fontSize="small" /></IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ ...DIALOG_CONTENT_SX, overflowX: 'auto' }}>
        {modoCambio && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} mb={1}>
            <ToggleButtonGroup value={tipoCambio} exclusive onChange={elegirTipo} size="small" aria-label="Tipo de cambio">
              {TIPOS_CAMBIO.map((t) => <ToggleButton key={t.valor} value={t.valor}>{t.etiqueta}</ToggleButton>)}
            </ToggleButtonGroup>
            <Typography sx={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>
              {TIPOS_CAMBIO.find((t) => t.valor === tipoCambio).ayuda}
            </Typography>
          </Stack>
        )}
        <EsquemaLlantas unidad={unidad} modoCambio={modoCambio && !guardando} seleccion={seleccion} onAlternar={alternar} />
      </DialogContent>

      <DialogActions sx={{ ...DIALOG_ACTIONS_SX, justifyContent: 'space-between' }}>
        <Box role="status">
          {modoCambio && (seleccion.length > 0
            ? <Posiciones posiciones={seleccion} />
            : <Typography sx={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Marca lo que se cambió</Typography>)}
        </Box>
        {modoCambio ? (
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={terminar} sx={GHOST_BTN_SX}>Cancelar</Button>
            <Button variant="contained" onClick={() => setEnFormulario(true)} disabled={seleccion.length === 0} sx={DARK_BTN_SX}>Continuar</Button>
          </Stack>
        ) : (
          <Button variant="contained" startIcon={<SwapHorizIcon />} onClick={() => setModoCambio(true)} sx={DARK_BTN_SX}>Cambiar llantas</Button>
        )}
      </DialogActions>
    </>
  );
};

export const EsquemaLlantasModal = ({ unidad, guardando, onCerrar, onRegistrar }) => (
  <Dialog open={Boolean(unidad)} onClose={guardando ? undefined : onCerrar} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }} aria-label="Esquema de llantas">
    {unidad && <Contenido key={unidad.id} unidad={unidad} guardando={guardando} onCerrar={onCerrar} onRegistrar={onRegistrar} />}
  </Dialog>
);
