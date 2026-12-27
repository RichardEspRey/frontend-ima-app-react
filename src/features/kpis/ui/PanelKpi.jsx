import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from '../../../shared/ui/piezas';
import {
  Search as SearchIcon,
  LockOutlined as LockOutlinedIcon,
  CheckCircleOutline as CheckCircleOutlineIcon,
} from '../../../shared/ui/iconos';
import {
  SENTIDO_KPI as SENTIDO, basesFechaDe, cuentaEtapas, conMetaDeBorrador, filtrarPersonasKpi, metaComoTexto,
  nombrePersonaKpi, textoMeta, useGuardarMetaKpi, usaBaseFecha, validarMeta,
} from '../../../entities/kpi';
import { iniciales } from '../../../entities/user';
import { COLOR, INPUT_SX, Pestanas, SECTION_LABEL_SX, describirError } from '../../../shared/ui';
import { TarjetaKpi } from './TarjetaKpi';
import { usePalomita } from '../../../shared/ui/usePalomita';

const AVISO_GUARDADO_MS = 3000;

const BOTON_SX = { textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' };

const llave = (clave, userId) => `${clave}:${userId}`;

const Seccion = ({ titulo, extra, children }) => (
  <Box>
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.25, minHeight: 30 }}>
      <Typography sx={{ ...SECTION_LABEL_SX }}>{titulo}</Typography>
      {extra}
    </Stack>
    {children}
  </Box>
);

const EditorMeta = ({ kpi, puedeEditar, borrador, setBorrador }) => {
  const [base, setBase] = useState(kpi.base_fecha || 'regreso');
  const [error, setError] = useState('');
  const [guardado, setGuardado] = useState(false);
  const temporizador = useRef(null);
  const { mutateAsync, isPending } = useGuardarMetaKpi();
  const [confirmando, confirmar] = usePalomita();
  const guardando = isPending || confirmando;

  useEffect(() => {
    setBase(kpi.base_fecha || 'regreso');
    setError('');
  }, [kpi.clave, kpi.base_fecha]);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const esTope = kpi.sentido === SENTIDO.TOPE;
  const cambioMeta = borrador.trim() !== metaComoTexto(kpi);
  const cambioBase = usaBaseFecha(kpi) && base !== kpi.base_fecha;
  const hayCambios = cambioMeta || cambioBase;

  const descartar = () => {
    setBorrador(metaComoTexto(kpi));
    setBase(kpi.base_fecha || 'regreso');
    setError('');
  };

  const guardar = async () => {
    const validada = validarMeta(borrador);
    if (!validada.ok) {
      setError(validada.error);
      return;
    }
    try {
      await mutateAsync({ kpi: kpi.clave, meta: validada.meta, baseFecha: usaBaseFecha(kpi) ? base : undefined });
      await confirmar();
      setGuardado(true);
      clearTimeout(temporizador.current);
      temporizador.current = setTimeout(() => setGuardado(false), AVISO_GUARDADO_MS);
    } catch (err) {
      setError(describirError(err).mensaje);
    }
  };

  if (!puedeEditar) {
    return (
      <Stack direction="row" spacing={1} alignItems="center" sx={{ color: COLOR.APAGADO }}>
        <LockOutlinedIcon sx={{ fontSize: 16 }} />
        <Typography variant="body2">
          {textoMeta(kpi)}. Para cambiarla hace falta el permiso «Editar metas de KPIs».
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: usaBaseFecha(kpi) ? '1fr auto' : '1fr' }, alignItems: 'start' }}>
        <TextField
          size="small"
          label={esTope ? 'Máximo por mes' : 'Meta por mes'}
          placeholder="Sin meta"
          type="number"
          value={borrador}
          onChange={(e) => { setBorrador(e.target.value); setError(''); setGuardado(false); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && hayCambios) guardar(); }}
          error={Boolean(error)}
          helperText={error || (esTope
            ? 'Cumple si el mes es igual o menor a este valor.'
            : 'Cumple si el mes es igual o mayor a este valor.')}
          slotProps={{
            htmlInput: { min: 0 },
            input: { sx: INPUT_SX, endAdornment: <InputAdornment position="end">{kpi.unidad}</InputAdornment> },
          }}
        />
        {usaBaseFecha(kpi) && (
          <Box>
            <Pestanas
              valor={base}
              onChange={(valor) => { setBase(valor); setGuardado(false); }}
              pestanas={basesFechaDe(kpi).map((b) => ({ id: b.id, etiqueta: b.nombre }))}
            />
            <Typography variant="caption" color={COLOR.APAGADO} sx={{ display: 'block', mt: 0.5, mx: 1.5 }}>
              {cuentaEtapas(kpi) ? "Determina el mes en que se contabiliza cada etapa." : "Determina el mes en que se contabiliza cada viaje."}
            </Typography>
          </Box>
        )}
      </Box>

      {hayCambios && (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ p: 1.25, pl: 2, borderRadius: 2, bgcolor: COLOR.LIENZO, border: `1px solid ${COLOR.BORDE}` }}>
          <Typography variant="body2" color={COLOR.TEXTO_SUAVE} sx={{ flexGrow: 1 }}>
            {cambioBase ? 'El histórico se recalcula al guardar.' : 'La vista previa ya muestra la meta nueva.'}
          </Typography>
          <Button size="small" onClick={descartar} disabled={guardando} sx={{ ...BOTON_SX, color: COLOR.APAGADO }}>
            Descartar
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={guardar}
            loading={guardando}
            sx={{ ...BOTON_SX, bgcolor: COLOR.ACCION, '&:hover': { bgcolor: COLOR.ACCION_HOVER, boxShadow: 'none' } }}
          >
            Guardar
          </Button>
        </Stack>
      )}

      {!hayCambios && guardado && (
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: COLOR.EXITO }}>
          <CheckCircleOutlineIcon sx={{ fontSize: 18 }} />
          <Typography variant="body2" fontWeight={600}>Meta guardada</Typography>
        </Stack>
      )}
    </Stack>
  );
};

const QuienLoVe = ({ kpi, personas, estaAsignado, ocupadas, onCambiar }) => {
  const [busqueda, setBusqueda] = useState('');
  const visibles = useMemo(() => filtrarPersonasKpi(personas, busqueda), [personas, busqueda]);
  const total = personas.filter((p) => estaAsignado(kpi, p)).length;
  const faltan = visibles.filter((p) => !estaAsignado(kpi, p));
  const sobran = visibles.filter((p) => estaAsignado(kpi, p));

  return (
    <Seccion
      titulo={`Visible en Inicio para ${total} de ${personas.length}`}
      extra={
        <Stack direction="row" spacing={0.5}>
          <Button size="small" disabled={faltan.length === 0} onClick={() => onCambiar(kpi, faltan, true)} sx={{ ...BOTON_SX, color: COLOR.INFO }}>
            Agregar {busqueda ? 'los filtrados' : 'a todos'}
          </Button>
          <Button size="small" disabled={sobran.length === 0} onClick={() => onCambiar(kpi, sobran, false)} sx={{ ...BOTON_SX, color: COLOR.APAGADO }}>
            Quitar {busqueda ? 'los filtrados' : 'a todos'}
          </Button>
        </Stack>
      }
    >
      <TextField
        size="small"
        fullWidth
        placeholder="Buscar persona"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        sx={{ mb: 1 }}
        slotProps={{
          input: {
            sx: INPUT_SX,
            startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
          },
        }}
      />
      <Paper elevation={0} sx={{ border: `1px solid ${COLOR.BORDE}`, borderRadius: 2, maxHeight: 360, overflowY: 'auto' }}>
        <List dense disablePadding>
          {visibles.length === 0 && (
            <Typography variant="body2" color={COLOR.TENUE} sx={{ py: 4, textAlign: 'center' }}>
              Sin resultados.
            </Typography>
          )}
          {visibles.map((persona, i) => {
            const dentro = estaAsignado(kpi, persona);
            return (
              <ListItemButton
                key={persona.id}
                divider={i < visibles.length - 1}
                disabled={ocupadas.has(llave(kpi.clave, persona.id))}
                onClick={() => onCambiar(kpi, [persona], !dentro)}
                sx={{ py: 0.75, '&.Ima-disabled': { opacity: 0.6 } }}
              >
                <ListItemIcon sx={{ minWidth: 44 }}>
                  <Avatar
                    sx={{
                      width: 30, height: 30, fontSize: '0.75rem', fontWeight: 650,
                      bgcolor: dentro ? COLOR.INFO_FONDO : COLOR.RELLENO, color: dentro ? COLOR.INFO : COLOR.TENUE,
                    }}
                  >
                    {iniciales(nombrePersonaKpi(persona))}
                  </Avatar>
                </ListItemIcon>
                <ListItemText
                  primary={nombrePersonaKpi(persona)}
                  secondary={[persona.user, persona.type].filter(Boolean).join(' · ')}
                  slotProps={{
                    primary: { variant: 'body2', fontWeight: 600, color: COLOR.TINTA, noWrap: true },
                    secondary: { variant: 'caption', color: COLOR.TENUE, noWrap: true },
                  }}
                />
                <Checkbox edge="end" size="small" checked={dentro} tabIndex={-1} disableRipple />
              </ListItemButton>
            );
          })}
        </List>
      </Paper>
    </Seccion>
  );
};

/**
 * El detalle de un KPI en el Gestor: su meta con vista previa en vivo, la fecha que
 * decide el mes y quién lo ve en Inicio.
 *
 * La meta se guarda con `useGuardarMetaKpi`; las asignaciones las hace quien usa el
 * panel con `onCambiar`, porque son por persona y pueden ir varias a la vez.
 *
 * @param {object} props Propiedades.
 * @param {object} props.kpi El KPI como lo devuelve `kpis.php`.
 * @param {Array.<object>} props.personas Las personas que se pueden asignar.
 * @param {Function} props.estaAsignado `(kpi, persona) => boolean`.
 * @param {Set.<string>} props.ocupadas Las asignaciones que se están guardando, como `clave:userId`.
 * @param {boolean} props.puedeEditar Si tiene `kpis_metas`.
 * @param {Function} props.onCambiar `(kpi, personas, dentro)`: asigna o quita a esas personas.
 * @returns {object} El panel.
 */
export function PanelKpi({ kpi, personas, estaAsignado, ocupadas, puedeEditar, onCambiar }) {
  const metaGuardada = metaComoTexto(kpi);
  const [borrador, setBorrador] = useState(metaGuardada);

  useEffect(() => {
    setBorrador(metaGuardada);
  }, [metaGuardada]);

  const vistaPrevia = useMemo(() => conMetaDeBorrador(kpi, borrador), [kpi, borrador]);

  return (
    <Paper elevation={0} sx={{ border: `1px solid ${COLOR.BORDE}`, borderRadius: 3, p: { xs: 2, md: 3 } }}>
      <Stack spacing={0.5} sx={{ mb: 2.5 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Chip size="small" label={kpi.modulo || 'General'} sx={{ fontWeight: 600, bgcolor: COLOR.RELLENO, color: COLOR.TEXTO_SUAVE, height: 22 }} />
          <Chip
            size="small"
            label={kpi.sentido === SENTIDO.TOPE ? 'Menos es mejor' : 'Más es mejor'}
            sx={{ fontWeight: 600, bgcolor: COLOR.LIENZO, color: COLOR.APAGADO, height: 22, border: `1px solid ${COLOR.BORDE}` }}
          />
        </Stack>
        <Typography variant="h5" fontWeight={650} color={COLOR.TINTA} letterSpacing="-0.02em">{kpi.nombre}</Typography>
        {kpi.descripcion && <Typography variant="body2" color={COLOR.APAGADO}>{kpi.descripcion}</Typography>}
      </Stack>

      <Stack spacing={3}>
        <Seccion titulo="Meta">
          <EditorMeta kpi={kpi} puedeEditar={puedeEditar} borrador={borrador} setBorrador={setBorrador} />
        </Seccion>

        <Seccion titulo="Vista previa · últimos 12 meses">
          <Box sx={{ maxWidth: 560 }}>
            <TarjetaKpi kpi={vistaPrevia} />
          </Box>
        </Seccion>

        <Divider />

        <QuienLoVe kpi={kpi} personas={personas} estaAsignado={estaAsignado} ocupadas={ocupadas} onCambiar={onCambiar} />
      </Stack>
    </Paper>
  );
}
