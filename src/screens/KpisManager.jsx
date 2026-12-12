import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, CircularProgress, InputAdornment, Paper, Switch, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import Flashy from '@pablotheblink/flashyjs';
import { useAuthStore } from '../store/useAuthStore';
import { asignarKpi, obtenerCatalogoKpis, obtenerSuscriptoresKpis } from '../services/kpis';
import { buscarPersonas, nombreDePersona } from '../utils/avisos';
import { agruparPorModulo, textoMeta } from '../utils/kpis';
import TarjetaKpi from '../components/Kpis/TarjetaKpi';
import DialogoMetaKpi from '../components/Kpis/DialogoMetaKpi';
import { PAGE_SHELL_SX, PAGE_OVERLINE_SX, PAGE_TITLE_SX, INPUT_SX, TABLE_CONTAINER_SX } from '../styles/estilosTabla';

const BORDE = '1px solid #e2e8f0';
const ANCHO_PERSONA = 240;

const TITULO_SECCION_SX = {
  color: '#94a3b8', fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.68rem', textTransform: 'uppercase',
};

const TODOS = 'todos';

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
  const [editando, setEditando] = useState(null);
  const [modulo, setModulo] = useState(TODOS);

  const cargarKpis = useCallback(async () => {
    setKpis(await obtenerCatalogoKpis());
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [, lista] = await Promise.all([cargarKpis(), obtenerSuscriptoresKpis()]);
      setPersonas(lista.personas);
      setAsignados(new Set(lista.suscripciones.map((s) => `${s.kpi}:${s.user_id}`)));
    } catch (err) {
      setError(err.message || 'No se pudo cargar el Gestor de KPIs.');
    } finally {
      setCargando(false);
    }
  }, [cargarKpis]);

  useEffect(() => {
    if (puedeGestionar) cargar();
  }, [puedeGestionar, cargar]);

  const visibles = useMemo(() => buscarPersonas(personas, busqueda), [personas, busqueda]);
  const todosLosGrupos = useMemo(() => agruparPorModulo(kpis), [kpis]);
  const grupos = modulo === TODOS ? todosLosGrupos : todosLosGrupos.filter((g) => g.modulo === modulo);
  const columnas = grupos.flatMap((g) => g.kpis);
  const totalDe = (kpi) => personas.filter((p) => asignados.has(`${kpi.clave}:${p.id}`)).length;

  const alternar = async (kpi, persona) => {
    const llave = `${kpi.clave}:${persona.id}`;
    if (guardando.has(llave)) return;
    const estaba = asignados.has(llave);

    const poner = (dentro) =>
      setAsignados((previos) => {
        const siguientes = new Set(previos);
        if (dentro) siguientes.add(llave);
        else siguientes.delete(llave);
        return siguientes;
      });

    setGuardando((previos) => new Set(previos).add(llave));
    poner(!estaba);
    try {
      await asignarKpi(kpi.clave, persona.id, !estaba);
    } catch (err) {
      poner(estaba);
      Flashy.error(err.message || `No se pudo cambiar ${kpi.nombre} para ${nombreDePersona(persona)}.`);
    } finally {
      setGuardando((previos) => {
        const siguientes = new Set(previos);
        siguientes.delete(llave);
        return siguientes;
      });
    }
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
        <Typography variant="h4" fontWeight={800} color="#0f172a" sx={PAGE_TITLE_SX}>
          Gestor de KPIs
        </Typography>
        <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
          Decide qué indicadores ve cada persona en Inicio.{puedeEditar ? ' Con el lápiz cambias la meta de cada uno.' : ''}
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
        <>
          {todosLosGrupos.length > 1 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
              {[{ modulo: TODOS, nombre: 'Todos', kpis }, ...todosLosGrupos.map((g) => ({ ...g, nombre: g.modulo }))].map((g) => {
                const activo = modulo === g.modulo;
                return (
                  <Chip
                    key={g.modulo}
                    label={`${g.nombre} · ${g.kpis.length}`}
                    onClick={() => setModulo(g.modulo)}
                    sx={{
                      fontWeight: 700,
                      bgcolor: activo ? '#0f172a' : '#fff',
                      color: activo ? '#fff' : '#475569',
                      border: '1px solid',
                      borderColor: activo ? '#0f172a' : '#e2e8f0',
                      '&:hover': { bgcolor: activo ? '#0f172a' : '#f1f5f9' },
                    }}
                  />
                );
              })}
            </Box>
          )}

          {grupos.map((grupo) => (
            <Box key={grupo.modulo} sx={{ mb: 4 }}>
              <Typography sx={{ ...TITULO_SECCION_SX, mb: 1 }}>{grupo.modulo}</Typography>
              <Box
                sx={{
                  display: 'grid', gap: 2.5,
                  gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' },
                }}
              >
                {grupo.kpis.map((kpi) => (
                  <TarjetaKpi key={kpi.clave} kpi={kpi} onEditar={puedeEditar ? setEditando : undefined} />
                ))}
              </Box>
            </Box>
          ))}

          <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 1.5 }}>
            <Typography sx={TITULO_SECCION_SX}>Quién los ve en Inicio</Typography>
            <TextField
              size="small"
              placeholder="Buscar persona"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              sx={{ width: 260, bgcolor: '#fff' }}
              slotProps={{
                input: {
                  sx: INPUT_SX,
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>

          <TableContainer component={Paper} elevation={0} sx={{ ...TABLE_CONTAINER_SX, maxHeight: 'calc(100vh - 230px)' }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell rowSpan={2} sx={{ bgcolor: '#fff', minWidth: ANCHO_PERSONA, borderBottom: BORDE, verticalAlign: 'bottom' }}>
                    <Typography variant="caption" fontWeight={700} color="#94a3b8" sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Persona
                    </Typography>
                  </TableCell>
                  {grupos.map((grupo) => (
                    <TableCell
                      key={grupo.modulo}
                      align="center"
                      colSpan={grupo.kpis.length}
                      sx={{ borderLeft: BORDE, borderBottom: 'none', bgcolor: '#fafbfc', py: 0.75 }}
                    >
                      <Typography variant="caption" fontWeight={800} color="#475569" sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {grupo.modulo}
                      </Typography>
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  {columnas.map((kpi) => {
                    const total = totalDe(kpi);
                    return (
                      <TableCell key={kpi.clave} align="center" sx={{ borderLeft: BORDE, borderBottom: BORDE, bgcolor: '#fff', minWidth: 150 }}>
                        <Typography variant="caption" fontWeight={800} color="#0f172a" sx={{ display: 'block', lineHeight: 1.2 }}>
                          {kpi.nombre}
                        </Typography>
                        <Typography variant="caption" color="#94a3b8" sx={{ display: 'block', lineHeight: 1.3 }}>
                          {textoMeta(kpi)} · {total} {total === 1 ? 'persona' : 'personas'}
                        </Typography>
                      </TableCell>
                    );
                  })}
                </TableRow>
              </TableHead>
              <TableBody>
                {visibles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={columnas.length + 1} align="center" sx={{ py: 5, color: '#94a3b8' }}>
                      Nadie coincide con la búsqueda.
                    </TableCell>
                  </TableRow>
                )}
                {visibles.map((persona) => (
                  <TableRow key={persona.id} hover>
                    <TableCell sx={{ minWidth: ANCHO_PERSONA }}>
                      <Typography variant="body2" fontWeight={700} color="#0f172a" noWrap>
                        {nombreDePersona(persona)}
                      </Typography>
                      <Typography variant="caption" color="#94a3b8" noWrap sx={{ display: 'block' }}>
                        {[persona.user, persona.type].filter(Boolean).join(' · ')}
                      </Typography>
                    </TableCell>
                    {columnas.map((kpi) => (
                      <TableCell key={kpi.clave} align="center" sx={{ borderLeft: BORDE, py: 0.25 }}>
                        <Switch
                          size="small"
                          checked={asignados.has(`${kpi.clave}:${persona.id}`)}
                          onChange={() => alternar(kpi, persona)}
                          slotProps={{ input: { 'aria-label': `${kpi.nombre} para ${nombreDePersona(persona)}` } }}
                        />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      <DialogoMetaKpi kpi={editando} onClose={() => setEditando(null)} onGuardado={cargarKpis} />
    </Box>
  );
};

export default KpisManager;
