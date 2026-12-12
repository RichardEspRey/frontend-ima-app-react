import { useMemo, useState } from "react"
import {
  Alert, Box, Chip, CircularProgress, InputAdornment, Paper, Switch, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Typography,
} from "@mui/material"
import SearchIcon from "@mui/icons-material/Search"
import {
  agruparPorModulo, filtrarPersonasKpi, nombrePersonaKpi, textoMeta, useAsignarKpi, useCatalogoKpis, useSuscriptoresKpis,
} from "../../entities/kpi"
import { DialogoMetaKpi, TarjetaKpi } from "../../features/kpis"
import {
  COLOR, EstadoError, INPUT_SX, PAGE_SHELL_SX, PageHeader, SECTION_LABEL_SX, TABLE_CONTAINER_SX, notify,
} from "../../shared/ui"
import { useAuthStore } from "../../store/useAuthStore"

const BORDE_CELDA = `1px solid ${COLOR.BORDE}`
const ANCHO_PERSONA = 240
const TODOS = "todos"

const llave = (kpi, userId) => `${kpi}:${userId}`

/**
 * Gestor de KPIs: los indicadores agrupados por módulo, con su meta, y una tabla
 * persona × KPI para decidir quién ve cada uno en Inicio.
 *
 * Entra quien tenga `kpis_gestor`; el lápiz de la meta aparece con `kpis_metas`.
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
  const [editando, setEditando] = useState(null)
  const [cambios, setCambios] = useState({})

  const kpis = useMemo(() => catalogo.data ?? [], [catalogo.data])
  const personas = useMemo(() => suscriptores.data?.personas ?? [], [suscriptores.data])
  const asignadosServidor = useMemo(
    () => new Set((suscriptores.data?.suscripciones ?? []).map((s) => llave(s.kpi, s.user_id))),
    [suscriptores.data],
  )
  const asignado = (kpi, persona) => cambios[llave(kpi.clave, persona.id)] ?? asignadosServidor.has(llave(kpi.clave, persona.id))

  const todosLosGrupos = useMemo(() => agruparPorModulo(kpis), [kpis])
  const grupos = modulo === TODOS ? todosLosGrupos : todosLosGrupos.filter((g) => g.modulo === modulo)
  const columnas = grupos.flatMap((g) => g.kpis)
  const visibles = useMemo(() => filtrarPersonasKpi(personas, busqueda), [personas, busqueda])
  const totalDe = (kpi) => personas.filter((p) => asignado(kpi, p)).length

  const alternar = (kpi, persona) => {
    const clave = llave(kpi.clave, persona.id)
    const dentro = !asignado(kpi, persona)
    setCambios((previos) => ({ ...previos, [clave]: dentro }))
    asignar.mutate(
      { kpi: kpi.clave, userId: persona.id, dentro },
      {
        onError: (error) => {
          setCambios((previos) => ({ ...previos, [clave]: !dentro }))
          notify.error(error.message || `No se pudo cambiar ${kpi.nombre} para ${nombrePersonaKpi(persona)}.`)
        },
      },
    )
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
        descripcion={`Decide qué indicadores ve cada persona en Inicio.${puedeEditar ? " Con el lápiz cambias la meta de cada uno." : ""}`}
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
        <>
          {todosLosGrupos.length > 1 && (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2.5 }}>
              {[{ modulo: TODOS, nombre: "Todos", kpis }, ...todosLosGrupos.map((g) => ({ ...g, nombre: g.modulo }))].map((g) => {
                const activo = modulo === g.modulo
                return (
                  <Chip
                    key={g.modulo}
                    label={`${g.nombre} · ${g.kpis.length}`}
                    onClick={() => setModulo(g.modulo)}
                    sx={{
                      fontWeight: 700,
                      bgcolor: activo ? COLOR.TINTA : COLOR.BLANCO,
                      color: activo ? COLOR.BLANCO : COLOR.TEXTO_SUAVE,
                      border: "1px solid",
                      borderColor: activo ? COLOR.TINTA : COLOR.BORDE,
                      "&:hover": { bgcolor: activo ? COLOR.TINTA : COLOR.RELLENO },
                    }}
                  />
                )
              })}
            </Box>
          )}

          {grupos.map((grupo) => (
            <Box key={grupo.modulo} sx={{ mb: 4 }}>
              <Typography sx={{ ...SECTION_LABEL_SX, mb: 1 }}>{grupo.modulo}</Typography>
              <Box
                sx={{
                  display: "grid", gap: 2.5,
                  gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" },
                }}
              >
                {grupo.kpis.map((kpi) => (
                  <TarjetaKpi key={kpi.clave} kpi={kpi} onEditar={puedeEditar ? setEditando : undefined} />
                ))}
              </Box>
            </Box>
          ))}

          <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 2, mb: 1.5 }}>
            <Typography sx={SECTION_LABEL_SX}>Quién los ve en Inicio</Typography>
            <TextField
              size="small"
              placeholder="Buscar persona"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              sx={{ width: 260, bgcolor: COLOR.BLANCO }}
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

          <TableContainer component={Paper} elevation={0} sx={{ ...TABLE_CONTAINER_SX, maxHeight: "calc(100vh - 230px)" }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell rowSpan={2} sx={{ bgcolor: COLOR.BLANCO, minWidth: ANCHO_PERSONA, borderBottom: BORDE_CELDA, verticalAlign: "bottom" }}>
                    <Typography variant="caption" fontWeight={700} color={COLOR.TENUE} sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      Persona
                    </Typography>
                  </TableCell>
                  {grupos.map((grupo) => (
                    <TableCell
                      key={grupo.modulo}
                      align="center"
                      colSpan={grupo.kpis.length}
                      sx={{ borderLeft: BORDE_CELDA, borderBottom: "none", bgcolor: COLOR.CABECERA, py: 0.75 }}
                    >
                      <Typography variant="caption" fontWeight={800} color={COLOR.TEXTO_SUAVE} sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        {grupo.modulo}
                      </Typography>
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  {columnas.map((kpi) => {
                    const total = totalDe(kpi)
                    return (
                      <TableCell key={kpi.clave} align="center" sx={{ borderLeft: BORDE_CELDA, borderBottom: BORDE_CELDA, bgcolor: COLOR.BLANCO, minWidth: 150 }}>
                        <Typography variant="caption" fontWeight={800} color={COLOR.TINTA} sx={{ display: "block", lineHeight: 1.2 }}>
                          {kpi.nombre}
                        </Typography>
                        <Typography variant="caption" color={COLOR.TENUE} sx={{ display: "block", lineHeight: 1.3 }}>
                          {textoMeta(kpi)} · {total} {total === 1 ? "persona" : "personas"}
                        </Typography>
                      </TableCell>
                    )
                  })}
                </TableRow>
              </TableHead>
              <TableBody>
                {visibles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={columnas.length + 1} align="center" sx={{ py: 5, color: COLOR.TENUE }}>
                      Nadie coincide con la búsqueda.
                    </TableCell>
                  </TableRow>
                )}
                {visibles.map((persona) => (
                  <TableRow key={persona.id} hover>
                    <TableCell sx={{ minWidth: ANCHO_PERSONA }}>
                      <Typography variant="body2" fontWeight={700} color={COLOR.TINTA} noWrap>
                        {nombrePersonaKpi(persona)}
                      </Typography>
                      <Typography variant="caption" color={COLOR.TENUE} noWrap sx={{ display: "block" }}>
                        {[persona.user, persona.type].filter(Boolean).join(" · ")}
                      </Typography>
                    </TableCell>
                    {columnas.map((kpi) => (
                      <TableCell key={kpi.clave} align="center" sx={{ borderLeft: BORDE_CELDA, py: 0.25 }}>
                        <Switch
                          size="small"
                          checked={asignado(kpi, persona)}
                          onChange={() => alternar(kpi, persona)}
                          slotProps={{ input: { "aria-label": `${kpi.nombre} para ${nombrePersonaKpi(persona)}` } }}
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

      <DialogoMetaKpi kpi={editando} onClose={() => setEditando(null)} />
    </Box>
  )
}
