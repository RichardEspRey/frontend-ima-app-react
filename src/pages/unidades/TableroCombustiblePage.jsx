import { useMemo, useState } from "react"
import {
  Alert,
  Box,
  Chip,
  Grid,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "../../shared/ui/piezas"
import { FilterList as FilterListIcon } from "../../shared/ui/iconos"
import { useQuery } from "@tanstack/react-query"

import TankConfigModal from "../../features/tracking/ui/TankConfigModal"
import UnitCard from "../../features/tracking/ui/UnitCard"
import {
  ESTATUS_SIN_VIAJE,
  ESTATUS_TABLERO,
  ESTATUS_TODOS,
  filtrarPorEstatus,
  lecturaTanqueSospechosa,
  obtenerTablero,
  useGuardarTanque,
} from "../../entities/tracking"
import { AvisoCarga, PageHeader, SIN_DATOS, notify, TarjetasEsqueleto } from "../../shared/ui"
import { COLOR } from "../../shared/ui/tokens"
import { Paginacion, usePaginacion } from "../../shared/ui"
import { Suelto } from "../../shared/ui/Estado"

/**
 * Tablero de combustible: niveles, autonomía y estatus de cada unidad.
 *
 * Es la misma telemetría que alimenta el mapa, vista como fichas en vez de como
 * mapa, para revisar la flota de un vistazo sin buscar unidad por unidad.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function TableroCombustiblePage() {
  const [estatus, setEstatus] = useState(ESTATUS_TODOS)
  const [enConfiguracion, setEnConfiguracion] = useState(null)

  const { data: unidades = [], isLoading, error, refetch } = useQuery({
    queryKey: ["tracking", "tablero"],
    queryFn: ({ signal }) => obtenerTablero({ signal }),
  })

  const guardarTanque = useGuardarTanque()

  const visibles = useMemo(() => filtrarPorEstatus(unidades, estatus), [unidades, estatus])
  const paginas = usePaginacion(visibles, { tamanos: [24, 48, 96], reiniciarCon: estatus })

  const sospechosas = useMemo(() => unidades.filter(lecturaTanqueSospechosa), [unidades])

  const guardar = async (truckId, galones, capacidad) => {
    try {
      await guardarTanque.mutateAsync({ truckId, galones, capacidad })
      notify.exito("Telemetría actualizada.")
      return true
    } catch (fallo) {
      notify.error(fallo)
      return false
    }
  }

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader
        titulo="Tablero de combustible"
        acciones={
          <Stack direction="row" spacing={2} alignItems="center">
            <Suelto tenue>Tiempo real</Suelto>
            <TextField
              select
              label="Filtrar por estatus"
              size="small"
              value={estatus}
              onChange={(e) => setEstatus(e.target.value)}
              sx={{ minWidth: 220 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <FilterListIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            >
              {ESTATUS_TABLERO.map((opcion) => (
                <MenuItem key={opcion} value={opcion}>
                  {opcion === ESTATUS_SIN_VIAJE ? "Sin viaje asignado" : opcion}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        }
      />

      {sospechosas.length > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Lecturas de tanque imposibles en{" "}
          {sospechosas.length === 1 ? "la unidad" : "las unidades"}{" "}
          {sospechosas.map((u) => u.unidad).join(", ")}:{" "}
          {sospechosas
            .map((u) => `${u.current_fuel} gal en un tanque de ${u.tank_capacity}`)
            .join("; ")}
          . El nivel mostrado está limitado a la capacidad del tanque.
        </Alert>
      )}

      <AvisoCarga error={error} que="las unidades" hayDatos={unidades.length > 0} onReintentar={refetch} />

      {isLoading ? (
        <TarjetasEsqueleto cantidad={8} alto={150} />
      ) : (
        <Grid container spacing={3}>
          {paginas.visibles.map((unidad) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={unidad.truck_id}>
              <UnitCard truck={unidad} onUpdate={guardar} onConfig={setEnConfiguracion} />
            </Grid>
          ))}

          {visibles.length === 0 && (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 4, textAlign: "center", bgcolor: COLOR.LIENZO }}>
                <Typography color="text.secondary">
                  {error && unidades.length === 0
                    ? SIN_DATOS
                    : estatus === ESTATUS_TODOS
                      ? "No hay unidades."
                      : `No hay unidades con el estatus «${estatus}».`}
                </Typography>
              </Paper>
            </Grid>
          )}
        </Grid>
      )}
      {!isLoading && <Paginacion {...paginas.props} sinMarco soloSiHaceFalta />}

      <TankConfigModal
        open={Boolean(enConfiguracion)}
        onClose={() => setEnConfiguracion(null)}
        onSave={guardar}
        truck={enConfiguracion}
      />
    </Box>
  )
}
