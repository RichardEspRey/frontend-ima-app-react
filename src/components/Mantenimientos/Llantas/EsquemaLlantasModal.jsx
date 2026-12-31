import React, { useEffect, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Box, Stack, Typography,
  Button, Checkbox, Tooltip, IconButton, Chip, TextField, ToggleButtonGroup, ToggleButton,
} from '@/components/ui/piezas';
import { Close as CloseIcon, SwapHoriz as SwapHorizIcon } from '@/components/ui/iconos';
import Swal from '@/components/ui/dialogo';

import {
  DIALOG_PAPER_SX, DIALOG_TITLE_SX, DIALOG_CONTENT_SX, DIALOG_ACTIONS_SX,
  DARK_BTN_SX, GHOST_BTN_SX, PAGE_OVERLINE_SX, ICON_BTN_SX, CHIP_SX,
} from '../../../styles/estilosTabla';
import {
  ESQUEMAS, UMBRAL_MILLAS, TIPOS_CAMBIO, estadoLlanta, grupoDeLlanta, diasDeUso,
  formatoFecha, formatoMillas, fechaHoy,
} from './llantasData';

const CHASIS_W = 210;
const TARJETA_W = 116;
const FILA_H = 118;

const COLORES = {
  ok: { llanta: '#1e293b', borde: '#e2e8f0', texto: '#15803d' },
  alerta: { llanta: '#92400e', borde: '#fde68a', texto: '#b45309' },
  critico: { llanta: '#991b1b', borde: '#fecaca', texto: '#b91c1c' },
  sinMillas: { llanta: '#475569', borde: '#e2e8f0', texto: '#64748b' },
  sinRegistro: { llanta: '#94a3b8', borde: '#e2e8f0', texto: '#94a3b8' },
};

const FORMA_SX = {
  cabina: { borderRadius: '36px 36px 10px 10px' },
  trasera: { borderRadius: '10px' },
  caja: { borderRadius: '8px' },
};

const ETIQUETA_TIPO = { llanta: 'Una llanta', yoyo: 'Yoyo', eje: 'Eje completo' };

const Llanta = ({ posicion, datos, modoCambio, seleccionada, onToggle }) => {
  const color = COLORES[estadoLlanta(datos)];
  const detalle = datos ? `${formatoMillas(datos.millas)} · ${formatoFecha(datos.fecha)}` : 'Sin registro';
  return (
    <Stack alignItems="center" spacing={0.25}>
      <Box sx={{ height: 28, display: 'flex', alignItems: 'center' }}>
        {modoCambio && (
          <Checkbox
            size="small"
            checked={seleccionada}
            onChange={() => onToggle(posicion)}
            sx={{ p: 0.25 }}
          />
        )}
      </Box>
      <Tooltip title={`L${posicion} · ${detalle}`}>
        <Box
          onClick={modoCambio ? () => onToggle(posicion) : undefined}
          sx={{
            width: 26, height: 66, borderRadius: 1.5, bgcolor: color.llanta,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: '0.65rem', fontWeight: 700,
            cursor: modoCambio ? 'pointer' : 'default',
            outline: seleccionada ? '3px solid #3b82f6' : 'none', outlineOffset: 2,
            backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 3px, transparent 3px 7px)',
          }}
        >
          {posicion}
        </Box>
      </Tooltip>
    </Stack>
  );
};

const TarjetaLlanta = ({ posicion, datos, seleccionada }) => {
  const estado = estadoLlanta(datos);
  const color = COLORES[estado];
  return (
    <Box
      sx={{
        width: TARJETA_W, p: 1, bgcolor: '#fff', borderRadius: 2,
        border: `1px solid ${seleccionada ? '#3b82f6' : color.borde}`,
        boxShadow: seleccionada ? '0 0 0 2px rgba(59,130,246,0.25)' : 'none',
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
        <Typography sx={{ fontWeight: 800, fontSize: '0.8rem', color: '#0f172a' }}>L{posicion}</Typography>
        {(estado === 'alerta' || estado === 'critico') && (
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color.texto }} />
        )}
      </Stack>
      {datos ? (
        <>
          <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: color.texto, fontVariantNumeric: 'tabular-nums' }}>
            {formatoMillas(datos.millas)}
          </Typography>
          <Typography sx={{ fontSize: '0.7rem', color: '#475569' }}>{formatoFecha(datos.fecha)}</Typography>
          <Typography sx={{ fontSize: '0.7rem', color: '#94a3b8' }}>{diasDeUso(datos.fecha)} días de uso</Typography>
          {datos.marca && (
            <Typography noWrap title={datos.marca} sx={{ fontSize: '0.68rem', color: '#94a3b8' }}>{datos.marca}</Typography>
          )}
        </>
      ) : (
        <Typography sx={{ fontSize: '0.72rem', color: '#94a3b8' }}>Sin registro</Typography>
      )}
    </Box>
  );
};

// Un segmento del vehículo (cabina, parte trasera o caja) con sus ejes. Es una
// rejilla de 3 columnas: tarjetas del lado del conductor | chasis | tarjetas
// del lado del copiloto. El fondo del chasis ocupa la columna central completa.
const Segmento = ({ segmento, unidad, modoCambio, seleccion, onToggle }) => {
  const relleno = segmento.relleno ?? 0;
  const filas = [relleno ? `${relleno}px` : null, ...segmento.ejes.map(() => `${FILA_H}px`)].filter(Boolean);
  const offset = relleno ? 2 : 1;

  const props = (p) => ({
    posicion: p, datos: unidad.llantas[p], seleccionada: seleccion.includes(p),
  });

  return (
    <Box
      sx={{
        display: 'grid', columnGap: '16px',
        gridTemplateColumns: `1fr ${CHASIS_W}px 1fr`, gridTemplateRows: filas.join(' '),
      }}
    >
      <Box
        sx={{
          gridColumn: 2, gridRow: `1 / span ${filas.length}`,
          bgcolor: '#e2e8f0', border: '1px solid #cbd5e1', ...FORMA_SX[segmento.forma],
        }}
      />
      {segmento.ejes.map((eje, i) => {
        const fila = i + offset;
        return (
          <React.Fragment key={eje.nombre}>
            <Stack direction="row" spacing={1} justifyContent="flex-end" alignItems="center" sx={{ gridColumn: 1, gridRow: fila }}>
              {eje.izq.map((p) => <TarjetaLlanta key={p} {...props(p)} />)}
            </Stack>
            <Box
              sx={{
                gridColumn: 2, gridRow: fila, position: 'relative', zIndex: 1,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1,
              }}
            >
              <Box sx={{ position: 'absolute', left: 24, right: 24, top: '50%', mt: '14px', height: 4, bgcolor: '#334155', borderRadius: 1 }} />
              <Stack direction="row" spacing={0.5} sx={{ position: 'relative' }}>
                {eje.izq.map((p) => <Llanta key={p} {...props(p)} modoCambio={modoCambio} onToggle={onToggle} />)}
              </Stack>
              <Typography sx={{ position: 'relative', fontSize: '0.62rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', mt: '-24px' }}>
                {eje.nombre}
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ position: 'relative' }}>
                {eje.der.map((p) => <Llanta key={p} {...props(p)} modoCambio={modoCambio} onToggle={onToggle} />)}
              </Stack>
            </Box>
            <Stack direction="row" spacing={1} justifyContent="flex-start" alignItems="center" sx={{ gridColumn: 3, gridRow: fila }}>
              {eje.der.map((p) => <TarjetaLlanta key={p} {...props(p)} />)}
            </Stack>
          </React.Fragment>
        );
      })}
    </Box>
  );
};

const Leyenda = () => (
  <Stack direction="row" spacing={2} flexWrap="wrap" justifyContent="center">
    {[
      ['ok', `Menos de ${formatoMillas(UMBRAL_MILLAS.alerta)}`],
      ['alerta', `${formatoMillas(UMBRAL_MILLAS.alerta)} o más`],
      ['critico', `${formatoMillas(UMBRAL_MILLAS.critico)} o más`],
      ['sinRegistro', 'Sin registro'],
    ].map(([estado, texto]) => (
      <Stack key={estado} direction="row" spacing={0.75} alignItems="center">
        <Box sx={{ width: 10, height: 18, borderRadius: 0.75, bgcolor: COLORES[estado].llanta }} />
        <Typography sx={{ fontSize: '0.75rem', color: '#475569' }}>{texto}</Typography>
      </Stack>
    ))}
  </Stack>
);

const FORMULARIO_VACIO = { fecha: '', marca: '', proveedor: '', comentarios: '' };

// Datos del cambio: fecha (hoy por omisión, editable), número de llantas
// (automático), marca, proveedor y comentarios.
const FormularioCambio = ({ open, unidad, tipoCambio, posiciones, guardando, onCancelar, onGuardar }) => {
  const [form, setForm] = useState(FORMULARIO_VACIO);
  const [intentado, setIntentado] = useState(false);

  useEffect(() => {
    if (open) { setForm({ ...FORMULARIO_VACIO, fecha: fechaHoy() }); setIntentado(false); }
  }, [open]);

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));
  const hoy = fechaHoy();
  const errores = {
    fecha: !form.fecha ? 'Indica la fecha' : form.fecha > hoy ? 'No puede ser una fecha futura' : '',
    marca: !form.marca.trim() ? 'Escribe la marca' : '',
    proveedor: !form.proveedor.trim() ? 'Escribe el proveedor' : '',
  };
  const valido = !Object.values(errores).some(Boolean);

  const guardar = () => {
    setIntentado(true);
    if (valido) onGuardar({ ...form, marca: form.marca.trim(), proveedor: form.proveedor.trim(), comentarios: form.comentarios.trim() });
  };

  return (
    <Dialog open={open} onClose={guardando ? undefined : onCancelar} maxWidth="sm" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
      <DialogTitle sx={DIALOG_TITLE_SX}>
        <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Registrar cambio · Unidad {unidad?.unidad}</Typography>
        <Typography variant="h6" fontWeight={800} color="#0f172a">{ETIQUETA_TIPO[tipoCambio]}</Typography>
      </DialogTitle>
      <DialogContent sx={DIALOG_CONTENT_SX}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {posiciones.map((p) => (
              <Chip key={p} label={`L${p}`} sx={{ ...CHIP_SX, bgcolor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }} />
            ))}
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Fecha del cambio" type="date" value={form.fecha} onChange={cambiar('fecha')}
              inputProps={{ max: hoy }} fullWidth size="small" required
              error={intentado && Boolean(errores.fecha)} helperText={intentado ? errores.fecha : ''}
            />
            <TextField
              label="Número de llantas" value={posiciones.length} fullWidth size="small"
              InputProps={{ readOnly: true }} helperText="Automático según la selección"
            />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Marca" value={form.marca} onChange={cambiar('marca')} fullWidth size="small" required
              inputProps={{ maxLength: 100 }} autoFocus
              error={intentado && Boolean(errores.marca)} helperText={intentado ? errores.marca : ''}
            />
            <TextField
              label="Proveedor" value={form.proveedor} onChange={cambiar('proveedor')} fullWidth size="small" required
              inputProps={{ maxLength: 150 }}
              error={intentado && Boolean(errores.proveedor)} helperText={intentado ? errores.proveedor : ''}
            />
          </Stack>
          <TextField
            label="Comentarios" value={form.comentarios} onChange={cambiar('comentarios')}
            fullWidth size="small" multiline minRows={3}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={DIALOG_ACTIONS_SX}>
        <Button variant="outlined" onClick={onCancelar} disabled={guardando} sx={GHOST_BTN_SX}>Cancelar</Button>
        <Button variant="contained" onClick={guardar} disabled={guardando} sx={DARK_BTN_SX}>
          {guardando ? 'Guardando…' : 'Guardar cambio'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const EsquemaLlantasModal = ({ open, unidad, onClose, onRegistrarCambio }) => {
  const [modoCambio, setModoCambio] = useState(false);
  const [tipoCambio, setTipoCambio] = useState('llanta');
  const [seleccion, setSeleccion] = useState([]);
  const [formAbierto, setFormAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const reiniciar = () => { setModoCambio(false); setTipoCambio('llanta'); setSeleccion([]); setFormAbierto(false); };

  useEffect(() => { if (!open) reiniciar(); }, [open]);

  if (!unidad) return null;

  const esquema = ESQUEMAS[unidad.tipo];
  const esCamion = unidad.tipo === 'camion';
  const ayuda = TIPOS_CAMBIO.find((t) => t.valor === tipoCambio)?.ayuda;

  // Un cambio es una sola llanta, un solo yoyo o un solo eje: tocar otra llanta
  // reemplaza la selección; tocar una ya marcada la quita.
  const toggle = (p) => {
    const grupo = grupoDeLlanta(unidad.tipo, tipoCambio, p);
    setSeleccion((s) => (s.includes(p) ? [] : grupo));
  };

  const elegirTipo = (_, valor) => {
    if (!valor) return;
    setTipoCambio(valor);
    setSeleccion([]);
  };

  const guardar = async (datos) => {
    setGuardando(true);
    try {
      await onRegistrarCambio({ unidad, tipoCambio, posiciones: seleccion, ...datos });
      reiniciar();
      Swal.fire({ title: 'Cambio registrado', icon: 'success', timer: 1400, showConfirmButton: false });
    } catch (e) {
      Swal.fire('No se pudo registrar el cambio', e.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={guardando ? undefined : onClose} maxWidth="md" fullWidth PaperProps={{ sx: DIALOG_PAPER_SX }}>
        <DialogTitle sx={DIALOG_TITLE_SX}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="overline" sx={PAGE_OVERLINE_SX}>
                Esquema de llantas · {esCamion ? 'Camión' : 'Caja'}
              </Typography>
              <Typography variant="h6" fontWeight={800} color="#0f172a">Unidad {unidad.unidad}</Typography>
            </Box>
            <IconButton onClick={onClose} size="small" sx={ICON_BTN_SX}><CloseIcon fontSize="small" /></IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent sx={{ ...DIALOG_CONTENT_SX, overflowX: 'auto' }}>
          {modoCambio && (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} mb={2}>
              <ToggleButtonGroup value={tipoCambio} exclusive onChange={elegirTipo} size="small">
                {TIPOS_CAMBIO.map((t) => <ToggleButton key={t.valor} value={t.valor}>{t.etiqueta}</ToggleButton>)}
              </ToggleButtonGroup>
              <Typography sx={{ fontSize: '0.8rem', color: '#475569' }}>{ayuda}</Typography>
            </Stack>
          )}

          <Box sx={{ minWidth: CHASIS_W + TARJETA_W * 4 + 80, pt: 1 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Box sx={{ bgcolor: '#fef08a', px: 1.25, py: 0.4, borderRadius: 1 }}>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#713f12' }}>Lado del conductor</Typography>
              </Box>
              <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                ▲ Frente
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#94a3b8' }}>Lado del copiloto</Typography>
            </Stack>

            <Stack spacing={2.5}>
              {esquema.segmentos.map((segmento, i) => (
                <Segmento
                  key={i}
                  segmento={segmento}
                  unidad={unidad}
                  modoCambio={modoCambio}
                  seleccion={seleccion}
                  onToggle={toggle}
                />
              ))}
            </Stack>

            <Box mt={3}><Leyenda /></Box>
          </Box>
        </DialogContent>

        <DialogActions sx={{ ...DIALOG_ACTIONS_SX, justifyContent: 'space-between' }}>
          <Box>
            {modoCambio && seleccion.length > 0 && (
              <Chip
                label={`${ETIQUETA_TIPO[tipoCambio]}: ${seleccion.map((p) => `L${p}`).join(', ')}`}
                sx={{ ...CHIP_SX, bgcolor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}
              />
            )}
          </Box>
          <Stack direction="row" spacing={1}>
            {modoCambio ? (
              <>
                <Button variant="outlined" onClick={reiniciar} sx={GHOST_BTN_SX}>Cancelar</Button>
                <Button variant="contained" disabled={seleccion.length === 0} onClick={() => setFormAbierto(true)} sx={DARK_BTN_SX}>
                  Continuar
                </Button>
              </>
            ) : (
              <Button variant="contained" startIcon={<SwapHorizIcon />} onClick={() => setModoCambio(true)} sx={DARK_BTN_SX}>
                Cambiar
              </Button>
            )}
          </Stack>
        </DialogActions>
      </Dialog>

      <FormularioCambio
        open={formAbierto}
        unidad={unidad}
        tipoCambio={tipoCambio}
        posiciones={seleccion}
        guardando={guardando}
        onCancelar={() => setFormAbierto(false)}
        onGuardar={guardar}
      />
    </>
  );
};
