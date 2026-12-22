import { useEffect, useMemo, useState } from 'react';
import {
  Avatar, Box, Button, Checkbox, Chip, Divider, InputAdornment, List, ListItemButton, ListItemIcon, ListItemText, Paper,
  Stack, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Flashy from '@pablotheblink/flashyjs';
import TarjetaKpi from './TarjetaKpi';
import { guardarMetaKpi } from '../../services/kpis';
import { buscarPersonas, nombreDePersona } from '../../utils/avisos';
import {
  SENTIDO, basesFechaDe, cuentaEtapas, conMetaDeBorrador, metaComoTexto, textoMeta, usaBaseFecha, validarMeta,
} from '../../utils/kpis';
import { iniciales } from '../../utils/perfil';
import { INPUT_SX } from '../../styles/estilosTabla';
import { mensajeDeError } from '../../utils/errores';

const ETIQUETA_SX = {
  color: '#94a3b8', fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.68rem', textTransform: 'uppercase',
};

const BOTON_SX = { textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none' };

const Seccion = ({ titulo, extra, children }) => (
  <Box>
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.25, minHeight: 30 }}>
      <Typography sx={ETIQUETA_SX}>{titulo}</Typography>
      {extra}
    </Stack>
    {children}
  </Box>
);

const EditorMeta = ({ kpi, puedeEditar, borrador, setBorrador, onGuardado }) => {
  const [base, setBase] = useState(kpi.base_fecha || 'regreso');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    setBase(kpi.base_fecha || 'regreso');
    setError('');
  }, [kpi.clave, kpi.base_fecha]);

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
    setGuardando(true);
    try {
      await guardarMetaKpi(kpi.clave, { meta: validada.meta, baseFecha: usaBaseFecha(kpi) ? base : undefined });
      await onGuardado();
      Flashy.success(`Se guardó la meta de ${kpi.nombre}.`);
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo guardar la meta.'));
    } finally {
      setGuardando(false);
    }
  };

  if (!puedeEditar) {
    return (
      <Stack direction="row" spacing={1} alignItems="center" sx={{ color: '#64748b' }}>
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
          onChange={(e) => { setBorrador(e.target.value); setError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && hayCambios) guardar(); }}
          error={Boolean(error)}
          helperText={error || (esTope
            ? 'Verde si el mes se queda en este número o debajo; rojo si lo pasa.'
            : 'Verde si el mes llega a este número; rojo si se queda debajo.')}
          slotProps={{
            htmlInput: { min: 0 },
            input: { sx: INPUT_SX, endAdornment: <InputAdornment position="end">{kpi.unidad}</InputAdornment> },
          }}
        />
        {usaBaseFecha(kpi) && (
          <Box>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={base}
              onChange={(_, valor) => valor && setBase(valor)}
              sx={{ '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 700, px: 1.75, borderRadius: 2 } }}
            >
              {basesFechaDe(kpi).map((b) => (
                <ToggleButton key={b.id} value={b.id}>{b.nombre}</ToggleButton>
              ))}
            </ToggleButtonGroup>
            <Typography variant="caption" color="#64748b" sx={{ display: 'block', mt: 0.5, mx: 1.5 }}>
              {cuentaEtapas(kpi) ? 'Decide en qué mes cuenta cada etapa.' : 'Decide en qué mes cuenta cada viaje.'}
            </Typography>
          </Box>
        )}
      </Box>

      {hayCambios && (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ p: 1.25, pl: 2, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
          <Typography variant="body2" color="#475569" sx={{ flexGrow: 1 }}>
            {cambioBase ? 'Las barras se recalculan al guardar.' : 'La vista previa ya muestra la meta nueva.'}
          </Typography>
          <Button size="small" onClick={descartar} disabled={guardando} sx={{ ...BOTON_SX, color: '#64748b' }}>
            Descartar
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={guardar}
            disabled={guardando}
            sx={{ ...BOTON_SX, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b', boxShadow: 'none' } }}
          >
            {guardando ? 'Guardando…' : 'Guardar'}
          </Button>
        </Stack>
      )}
    </Stack>
  );
};

const QuienLoVe = ({ kpi, personas, asignados, guardando, onCambiar }) => {
  const [busqueda, setBusqueda] = useState('');
  const visibles = useMemo(() => buscarPersonas(personas, busqueda), [personas, busqueda]);
  const tiene = (persona) => asignados.has(`${kpi.clave}:${persona.id}`);
  const total = personas.filter(tiene).length;
  const faltan = visibles.filter((p) => !tiene(p));
  const sobran = visibles.filter(tiene);

  return (
    <Seccion
      titulo={`Quién lo ve en Inicio · ${total} de ${personas.length}`}
      extra={
        <Stack direction="row" spacing={0.5}>
          <Button size="small" disabled={faltan.length === 0} onClick={() => onCambiar(kpi, faltan, true)} sx={{ ...BOTON_SX, color: '#1d4ed8' }}>
            Agregar {busqueda ? 'los filtrados' : 'a todos'}
          </Button>
          <Button size="small" disabled={sobran.length === 0} onClick={() => onCambiar(kpi, sobran, false)} sx={{ ...BOTON_SX, color: '#64748b' }}>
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
      <Paper elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 2, maxHeight: 360, overflowY: 'auto' }}>
        <List dense disablePadding>
          {visibles.length === 0 && (
            <Typography variant="body2" color="#94a3b8" sx={{ py: 4, textAlign: 'center' }}>
              Nadie coincide con la búsqueda.
            </Typography>
          )}
          {visibles.map((persona, i) => {
            const dentro = tiene(persona);
            const ocupado = guardando.has(`${kpi.clave}:${persona.id}`);
            return (
              <ListItemButton
                key={persona.id}
                divider={i < visibles.length - 1}
                disabled={ocupado}
                onClick={() => onCambiar(kpi, [persona], !dentro)}
                sx={{ py: 0.75, '&.Mui-disabled': { opacity: 0.6 } }}
              >
                <ListItemIcon sx={{ minWidth: 44 }}>
                  <Avatar sx={{ width: 30, height: 30, fontSize: '0.75rem', fontWeight: 800, bgcolor: dentro ? '#dbeafe' : '#f1f5f9', color: dentro ? '#1d4ed8' : '#94a3b8' }}>
                    {iniciales(nombreDePersona(persona))}
                  </Avatar>
                </ListItemIcon>
                <ListItemText
                  primary={nombreDePersona(persona)}
                  secondary={[persona.user, persona.type].filter(Boolean).join(' · ')}
                  slotProps={{
                    primary: { variant: 'body2', fontWeight: 700, color: '#0f172a', noWrap: true },
                    secondary: { variant: 'caption', color: '#94a3b8', noWrap: true },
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

const PanelKpi = ({ kpi, personas, asignados, guardando, puedeEditar, onCambiar, onMetaGuardada }) => {
  const metaGuardada = metaComoTexto(kpi);
  const [borrador, setBorrador] = useState(metaGuardada);

  useEffect(() => {
    setBorrador(metaGuardada);
  }, [metaGuardada]);

  const vistaPrevia = useMemo(() => conMetaDeBorrador(kpi, borrador), [kpi, borrador]);

  return (
    <Paper elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 3, p: { xs: 2, md: 3 } }}>
      <Stack spacing={0.5} sx={{ mb: 2.5 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Chip size="small" label={kpi.modulo || 'General'} sx={{ fontWeight: 700, bgcolor: '#f1f5f9', color: '#475569', height: 22 }} />
          <Chip
            size="small"
            label={kpi.sentido === SENTIDO.TOPE ? 'Menos es mejor' : 'Más es mejor'}
            sx={{ fontWeight: 700, bgcolor: '#f8fafc', color: '#64748b', height: 22, border: '1px solid #e2e8f0' }}
          />
        </Stack>
        <Typography variant="h5" fontWeight={800} color="#0f172a" letterSpacing="-0.02em">{kpi.nombre}</Typography>
        {kpi.descripcion && <Typography variant="body2" color="#64748b">{kpi.descripcion}</Typography>}
      </Stack>

      <Stack spacing={3}>
        <Seccion titulo="Meta">
          <EditorMeta
            kpi={kpi}
            puedeEditar={puedeEditar}
            borrador={borrador}
            setBorrador={setBorrador}
            onGuardado={onMetaGuardada}
          />
        </Seccion>

        <Seccion titulo="Vista previa · últimos 12 meses">
          <Box sx={{ maxWidth: 560 }}>
            <TarjetaKpi kpi={vistaPrevia} />
          </Box>
        </Seccion>

        <Divider />

        <QuienLoVe kpi={kpi} personas={personas} asignados={asignados} guardando={guardando} onCambiar={onCambiar} />
      </Stack>
    </Paper>
  );
};

export default PanelKpi;
