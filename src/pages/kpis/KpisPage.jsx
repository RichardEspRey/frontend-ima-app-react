import { useMemo, useState } from "react"
import {
  Alert,
  Avatar,
  AvatarGroup,
  Box,
  Chip,
  CircularProgress,
  InputAdornment,
  List,
  ListItemButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "../../shared/ui/piezas"
import { Search as SearchIcon } from "../../shared/ui/iconos"
import {
  agruparPorModulo, nombrePersonaKpi, textoMeta, useAsignarKpi, useCatalogoKpis, useSuscriptoresKpis,
} from "../../entities/kpi"
import { MiniSerieKpi, PanelKpi } from "../../features/kpis"
import {
  COLOR, EstadoError, INPUT_SX, PAGE_SHELL_SX, PageHeader, SECTION_LABEL_SX, describirError, notify,
} from "../../shared/ui"
import { useAuthStore } from "../../store/useAuthStore"

const TODOS = "todos"

const llave = (kpi, userId) => `${kpi}:${userId}`

const normalizar = (texto) => String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

const FilaKpi = ({ kpi, seleccionado, personasDentro, onClick }) => (
  <ListItemButton
    selected={seleccionado}
    onClick={onClick}
    sx={{
      borderRadius: 2, px: 1.5, py: 1.25, mb: 0.5, alignItems: "center", gap: 1.5,
      border: "1px solid", borderColor: seleccionado ? COLOR.ENLACE : "transparent",
      "&.Ima-selected": { bgcolor: COLOR.BLANCO, boxShadow: "0 1px 3px rgba(15, 23, 42, 0.08)" },
      "&.Ima-selected:hover": { bgcolor: COLOR.BLANCO },
      "&:hover": { bgcolor: COLOR.BLANCO },
    }}
  >
    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
      <Typography variant="body2" fontWeight={650} color={COLOR.TINTA} noWrap>{kpi.nombre}</Typography>
      <Typography variant="caption" color={COLOR.APAGADO} noWrap sx={{ display: "block" }}>{textoMeta(kpi)}</Typography>
      <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.75 }}>
        {personasDentro.length > 0 && (
          <Tooltip title={personasDentro.map(nombrePersonaKpi).join(", ")}>
            <AvatarGroup
              max={4}
              sx={{
                "& .ImaAvatar-root": {
                  width: 20, height: 20, fontSize: "0.72rem", fontWeight: 650,
                  bgcolor: COLOR.INFO_FONDO, color: COLOR.INFO, borderColor: COLOR.BLANCO,
                },
              }}
            >
              {personasDentro.map((p) => (
                <Avatar key={p.id}>{nombrePersonaKpi(p)[0]?.toUpperCase()}</Avatar>
              ))}
            </AvatarGroup>
          </Tooltip>
        )}
        <Typography variant="caption" color={COLOR.TENUE} fontWeight={600}>
          {personasDentro.length === 0
            ? "Nadie lo ve"
            : `${personasDentro.length} ${personasDentro.length === 1 ? "persona" : "personas"}`}
        </Typography>
      </Stack>
    </Box>
    <MiniSerieKpi kpi={kpi} />
  </ListItemButton>
)

/**
 * Gestor de KPIs: lista y detalle.
 *
 * A la izquierda los indicadores agrupados por módulo, con su meta, quién los ve y
 * una mini gráfica; a la derecha el elegido, con su meta (vista previa en vivo antes
 * de guardar), la fecha que decide el mes y la lista de personas.
 *
 * Entra quien tenga `kpis_gestor`; la meta se edita con `kpis_metas`.
 * Un KPI nuevo aparece solo: es una fila en `kpis` y su cálculo en `kpis.php`.
 *
 * @returns {object} La pantalla.
 */
export default function KpisPage() {
  const permisos = useAuthStore((estado) => estado.userPermissions)
  const puedeGestionar = permisos?.kpis_gestor === true
  const puedeEditar = permisos?.kpis_metas === true

  const catalogo = useCatalogoKpis(puedeGestionar)
  const suscriptores = useSuscriptoresKpis(puedeGestionar)
  const asignar = useAsignarKpi()

  const [busqueda, setBusqueda] = useState("")
  const [modulo, setModulo] = useState(TODOS)
  const [seleccion, setSeleccion] = useState(null)
  const [cambios, setCambios] = useState({})
  const [ocupadas, setOcupadas] = useState(() => new Set())

  const kpis = useMemo(() => catalogo.data ?? [], [catalogo.data])
  const personas = useMemo(() => suscriptores.data?.personas ?? [], [suscriptores.data])
  const asignadosServidor = useMemo(
    () => new Set((suscriptores.data?.suscripciones ?? []).map((s) => llave(s.kpi, s.user_id))),
    [suscriptores.data],
  )
  const estaAsignado = (kpi, persona) =>
    cambios[llave(kpi.clave, persona.id)] ?? asignadosServidor.has(llave(kpi.clave, persona.id))

  const todosLosGrupos = useMemo(() => agruparPorModulo(kpis), [kpis])
  const grupos = useMemo(() => {
    const buscado = normalizar(busqueda).trim()
    return todosLosGrupos
      .filter((g) => modulo === TODOS || g.modulo === modulo)
      .map((g) => ({
        ...g,
        kpis: buscado ? g.kpis.filter((k) => normalizar(`${k.nombre} ${k.descripcion}`).includes(buscado)) : g.kpis,
      }))
      .filter((g) => g.kpis.length > 0)
  }, [todosLosGrupos, modulo, busqueda])

  const elegido = kpis.find((k) => k.clave === seleccion) ?? kpis[0] ?? null

  const cambiar = async (kpi, lista, dentro) => {
    const pendientes = lista.filter((p) => !ocupadas.has(llave(kpi.clave, p.id)))
    if (pendientes.length === 0) return
    const claves = pendientes.map((p) => llave(kpi.clave, p.id))
    const ocupar = (si) =>
      setOcupadas((previas) => {
        const siguientes = new Set(previas)
        claves.forEach((c) => (si ? siguientes.add(c) : siguientes.delete(c)))
        return siguientes
      })

    ocupar(true)
    setCambios((previos) => ({ ...previos, ...Object.fromEntries(claves.map((c) => [c, dentro])) }))
    const resultados = await Promise.allSettled(
      pendientes.map((p) => asignar.mutateAsync({ kpi: kpi.clave, userId: p.id, dentro })),
    )
    const fallidas = claves.filter((_, i) => resultados[i].status === "rejected")
    if (fallidas.length > 0) {
      setCambios((previos) => ({ ...previos, ...Object.fromEntries(fallidas.map((c) => [c, !dentro])) }))
      const primero = resultados.find((r) => r.status === "rejected")
      notify.error(describirError(primero.reason).mensaje || `No se pudo cambiar ${kpi.nombre}.`)
    }
    ocupar(false)
  }

  if (!puedeGestionar) {
    return (
      <Box sx={PAGE_SHELL_SX}>
        <Alert severity="error">No tienes acceso al Gestor de KPIs.</Alert>
      </Box>
    )
  }

  const error = catalogo.error || suscriptores.error
  const cargando = catalogo.isPending || suscriptores.isPending

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        seccion="Configuración"
        titulo="Gestor de KPIs"
        descripcion="Elige un indicador para ajustar su meta y decidir quién lo ve en Inicio."
      />

      {error && (
        <EstadoError
          error={error}
          onReintentar={() => {
            catalogo.refetch()
            suscriptores.refetch()
          }}
        />
      )}

      {cargando ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress size={28} />
        </Box>
      ) : (
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "360px minmax(0, 1fr)" }, alignItems: "start" }}>
          <Paper
            elevation={0}
            sx={{
              p: 1.5, borderRadius: 3, bgcolor: COLOR.LIENZO, border: `1px solid ${COLOR.BORDE}`,
              position: { lg: "sticky" }, top: { lg: 16 },
            }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Buscar indicador"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              sx={{ mb: 1.25, bgcolor: COLOR.BLANCO }}
              slotProps={{
                input: {
                  sx: INPUT_SX,
                  startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
                },
              }}
            />
            {todosLosGrupos.length > 1 && (
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mb: 1.25 }}>
                {[{ modulo: TODOS, nombre: "Todos" }, ...todosLosGrupos.map((g) => ({ modulo: g.modulo, nombre: g.modulo }))].map((g) => {
                  const activo = modulo === g.modulo
                  return (
                    <Chip
                      key={g.modulo}
                      size="small"
                      label={g.nombre}
                      onClick={() => setModulo(g.modulo)}
                      sx={{
                        fontWeight: 600,
                        bgcolor: activo ? COLOR.ACCION : COLOR.BLANCO,
                        color: activo ? COLOR.SOBRE_COLOR : COLOR.TEXTO_SUAVE,
                        border: "1px solid",
                        borderColor: activo ? COLOR.ENLACE : COLOR.BORDE,
                        "&:hover": { bgcolor: activo ? COLOR.ACCION : COLOR.RELLENO },
                      }}
                    />
                  )
                })}
              </Box>
            )}

            {grupos.length === 0 && (
              <Typography variant="body2" color={COLOR.TENUE} sx={{ py: 4, textAlign: "center" }}>
                Ningún indicador coincide.
              </Typography>
            )}
            {grupos.map((grupo) => (
              <Box key={grupo.modulo} sx={{ mb: 1 }}>
                <Typography sx={{ ...SECTION_LABEL_SX, px: 1, py: 0.75 }}>{grupo.modulo}</Typography>
                <List disablePadding>
                  {grupo.kpis.map((kpi) => (
                    <FilaKpi
                      key={kpi.clave}
                      kpi={kpi}
                      seleccionado={elegido?.clave === kpi.clave}
                      personasDentro={personas.filter((p) => estaAsignado(kpi, p))}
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
              estaAsignado={estaAsignado}
              ocupadas={ocupadas}
              puedeEditar={puedeEditar}
              onCambiar={cambiar}
            />
          ) : (
            <Paper elevation={0} sx={{ border: `1px dashed ${COLOR.BORDE_FUERTE}`, borderRadius: 3, py: 8, textAlign: "center" }}>
              <Typography color={COLOR.TENUE}>Todavía no hay indicadores.</Typography>
            </Paper>
          )}
        </Box>
      )}
    </Box>
  )
}
