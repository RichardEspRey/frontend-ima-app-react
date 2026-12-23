import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, AvatarGroup, Avatar, Box, Button, Chip, CircularProgress, InputAdornment, List, ListItemButton, Paper, Stack,
  TextField, Tooltip, Typography,
} from '@/components/ui/piezas';
import { Search as SearchIcon } from '../components/ui/iconos';
import Flashy from '@pablotheblink/flashyjs';
import { useAuthStore } from '../store/useAuthStore';
import { asignarKpi, obtenerCatalogoKpis, obtenerSuscriptoresKpis } from '../services/kpis';
import { nombreDePersona } from '../utils/avisos';
import { agruparPorModulo, mesesConEstado, textoMeta } from '../utils/kpis';
import { COLORES_ESTADO } from '../components/Kpis/coloresKpi';
import PanelKpi from '../components/Kpis/PanelKpi';
import { PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, INPUT_SX } from '../styles/estilosTabla';
import { mensajeDeError } from '../utils/errores';

const TODOS = 'todos';

const ETIQUETA_SX = {
  color: 'var(--fg-subtle)', fontWeight: 600, fontSize: '0.72rem',
};

const llave = (clave, userId) => `${clave}:${userId}`;

const normalizar = (texto) => String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const MiniSerie = ({ kpi }) => {
  const meses = mesesConEstado(kpi);
  const tope = Math.max(...meses.map((m) => Number(m.valor) || 0), 1);
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: 26, width: 84, flexShrink: 0 }}>
      {meses.map((m) => (
        <Box
          key={m.mes}
          sx={{
            flex: 1,
            height: Math.max(((Number(m.valor) || 0) / tope) * 26, 2),
            borderRadius: '2px',
            bgcolor: COLORES_ESTADO[m.estado].barra,
          }}
        />
      ))}
    </Box>
  );
};

const FilaKpi = ({ kpi, seleccionado, personasDentro, onClick }) => (
  <ListItemButton
    selected={seleccionado}
    onClick={onClick}
    sx={{
      borderRadius: 2,
      px: 1.5,
      py: 1.25,
      mb: 0.5,
      alignItems: 'center',
      gap: 1.5,
      border: '1px solid',
      borderColor: seleccionado ? 'var(--marca-texto)' : 'transparent',
      '&.Ima-selected': { bgcolor: 'var(--surface)', boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)' },
      '&.Ima-selected:hover': { bgcolor: 'var(--surface)' },
      '&:hover': { bgcolor: 'var(--surface)' },
    }}
  >
    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
      <Typography variant="body2" fontWeight={650} color="var(--fg)" noWrap>{kpi.nombre}</Typography>
      <Typography variant="caption" color="var(--fg-subtle)" noWrap sx={{ display: 'block' }}>{textoMeta(kpi)}</Typography>
      <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.75 }}>
        {personasDentro.length > 0 ? (
          <Tooltip title={personasDentro.map(nombreDePersona).join(', ')}>
            <AvatarGroup
              max={4}
              sx={{ '& .ImaAvatar-root': { width: 20, height: 20, fontSize: '0.72rem', fontWeight: 650, bgcolor: 'var(--blue-100)', color: 'var(--blue-700)', borderColor: '#fff' } }}
            >
              {personasDentro.map((p) => (
                <Avatar key={p.id}>{nombreDePersona(p)[0]?.toUpperCase()}</Avatar>
              ))}
            </AvatarGroup>
          </Tooltip>
        ) : null}
        <Typography variant="caption" color="var(--fg-subtle)" fontWeight={600}>
          {personasDentro.length === 0 ? 'Sin usuarios asignados' : `${personasDentro.length} ${personasDentro.length === 1 ? 'persona' : 'personas'}`}
        </Typography>
      </Stack>
    </Box>
    <MiniSerie kpi={kpi} />
  </ListItemButton>
);

const KpisManager = () => {
  const permisos = useAuthStore((e) => e.userPermissions);
  const puedeGestionar = permisos?.kpis_gestor === true;
  const puedeEditar = permisos?.kpis_metas === true;

  const [kpis, setKpis] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [asignados, setAsignados] = useState(() => new Set());
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(() => new Set());
  const [busqueda, setBusqueda] = useState('');
  const [modulo, setModulo] = useState(TODOS);
  const [seleccion, setSeleccion] = useState(null);

  const cargarKpis = useCallback(async () => {
    setKpis(await obtenerCatalogoKpis());
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [, lista] = await Promise.all([cargarKpis(), obtenerSuscriptoresKpis()]);
      setPersonas(lista.personas);
      setAsignados(new Set(lista.suscripciones.map((s) => llave(s.kpi, s.user_id))));
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo cargar el Gestor de KPIs.'));
    } finally {
      setCargando(false);
    }
  }, [cargarKpis]);

  useEffect(() => {
    if (puedeGestionar) cargar();
  }, [puedeGestionar, cargar]);

  const todosLosGrupos = useMemo(() => agruparPorModulo(kpis), [kpis]);
  const grupos = useMemo(() => {
    const buscado = normalizar(busqueda).trim();
    return todosLosGrupos
      .filter((g) => modulo === TODOS || g.modulo === modulo)
      .map((g) => ({
        ...g,
        kpis: buscado ? g.kpis.filter((k) => normalizar(`${k.nombre} ${k.descripcion}`).includes(buscado)) : g.kpis,
      }))
      .filter((g) => g.kpis.length > 0);
  }, [todosLosGrupos, modulo, busqueda]);

  const elegido = kpis.find((k) => k.clave === seleccion) ?? kpis[0] ?? null;
  const personasDentro = (kpi) => personas.filter((p) => asignados.has(llave(kpi.clave, p.id)));

  const cambiar = async (kpi, lista, dentro) => {
    const pendientes = lista.filter((p) => !guardando.has(llave(kpi.clave, p.id)));
    if (pendientes.length === 0) return;
    const llaves = pendientes.map((p) => llave(kpi.clave, p.id));

    const poner = (claves, adentro) =>
      setAsignados((previos) => {
        const siguientes = new Set(previos);
        claves.forEach((c) => (adentro ? siguientes.add(c) : siguientes.delete(c)));
        return siguientes;
      });
    const ocupar = (claves, ocupado) =>
      setGuardando((previos) => {
        const siguientes = new Set(previos);
        claves.forEach((c) => (ocupado ? siguientes.add(c) : siguientes.delete(c)));
        return siguientes;
      });

    ocupar(llaves, true);
    poner(llaves, dentro);
    const resultados = await Promise.allSettled(pendientes.map((p) => asignarKpi(kpi.clave, p.id, dentro)));
    const fallidas = llaves.filter((_, i) => resultados[i].status === 'rejected');
    if (fallidas.length > 0) {
      poner(fallidas, !dentro);
      const primero = resultados.find((r) => r.status === 'rejected');
      Flashy.error(mensajeDeError(primero.reason, '') || `No se pudo cambiar ${kpi.nombre} para ${fallidas.length} ${fallidas.length === 1 ? 'persona' : 'personas'}.`);
    }
    ocupar(llaves, false);
  };

  if (!puedeGestionar) {
    return (
      <Box sx={PAGE_SHELL_SX}>
        <Alert severity="error">No tienes acceso al Gestor de KPIs.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={PAGE_SHELL_SX}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="overline" sx={PAGE_OVERLINE_SX}>Configuración</Typography>
        <Typography variant="h4" component="h1" fontWeight={650} color="var(--fg)" sx={PAGE_TITLE_SX}>
          Gestor de KPIs
        </Typography>
        <Typography variant="body2" color="var(--fg-subtle)" sx={{ mt: 0.5 }}>
          Metas y visibilidad de los indicadores que se muestran en Inicio.
        </Typography>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={cargar}>Reintentar</Button>}>
          {error}
        </Alert>
      )}

      {cargando && kpis.length === 0 ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress size={28} />
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '360px minmax(0, 1fr)' }, alignItems: 'start' }}>
          <Paper
            elevation={0}
            sx={{
              p: 1.5, borderRadius: '8px', bgcolor: 'var(--surface-2)', border: '1px solid var(--line)',
              position: { lg: 'sticky' }, top: { lg: 16 },
            }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Buscar indicador"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              sx={{ mb: 1.25, bgcolor: 'var(--surface)' }}
              slotProps={{
                input: {
                  sx: INPUT_SX,
                  startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
                },
              }}
            />
            {todosLosGrupos.length > 1 && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1.25 }}>
                {[{ modulo: TODOS, nombre: 'Todos' }, ...todosLosGrupos.map((g) => ({ modulo: g.modulo, nombre: g.modulo }))].map((g) => {
                  const activo = modulo === g.modulo;
                  return (
                    <Chip
                      key={g.modulo}
                      size="small"
                      label={g.nombre}
                      onClick={() => setModulo(g.modulo)}
                      sx={{
                        fontWeight: 600,
                        bgcolor: activo ? 'var(--accion)' : 'var(--surface)',
                        color: activo ? '#fff' : 'var(--fg-muted)',
                        border: '1px solid',
                        borderColor: activo ? 'var(--marca-texto)' : 'var(--line)',
                        '&:hover': { bgcolor: activo ? 'var(--accion)' : 'var(--surface-3)' },
                      }}
                    />
                  );
                })}
              </Box>
            )}

            {grupos.length === 0 && (
              <Typography variant="body2" color="var(--fg-subtle)" sx={{ py: 4, textAlign: 'center' }}>
                Ningún indicador coincide.
              </Typography>
            )}
            {grupos.map((grupo) => (
              <Box key={grupo.modulo} sx={{ mb: 1 }}>
                <Typography sx={{ ...ETIQUETA_SX, px: 1, py: 0.75 }}>{grupo.modulo}</Typography>
                <List disablePadding>
                  {grupo.kpis.map((kpi) => (
                    <FilaKpi
                      key={kpi.clave}
                      kpi={kpi}
                      seleccionado={elegido?.clave === kpi.clave}
                      personasDentro={personasDentro(kpi)}
                      onClick={() => setSeleccion(kpi.clave)}
                    />
                  ))}
                </List>
              </Box>
            ))}
          </Paper>

          {elegido ? (
            <PanelKpi
              key={elegido.clave}
              kpi={elegido}
              personas={personas}
              asignados={asignados}
              guardando={guardando}
              puedeEditar={puedeEditar}
              onCambiar={cambiar}
              onMetaGuardada={cargarKpis}
            />
          ) : (
            <Paper elevation={0} sx={{ border: '1px dashed var(--line-strong)', borderRadius: '8px', py: 8, textAlign: 'center' }}>
              <Typography color="var(--fg-subtle)">{error ? 'Sin datos por mostrar.' : 'No hay indicadores.'}</Typography>
            </Paper>
          )}
        </Box>
      )}
    </Box>
  );
};

export default KpisManager;
