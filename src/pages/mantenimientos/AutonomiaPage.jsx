import { Box, Chip, Stack } from "../../shared/ui/piezas"

import { TablaAutonomia, useAutonomiaFlota } from "../../features/autonomia"
import { NIVEL_RENDIMIENTO, REGISTROS_POR_CAMION } from "../../entities/autonomy"
import { FORMA_NIVEL } from "../../features/autonomia/ui/coloresRendimiento"
import { BotonActualizar, PAGE_SHELL_SX, PageHeader } from "../../shared/ui"
import { Estado } from "../../shared/ui/Estado"

/**
 * Rendimiento de la flota: millas por galón de cada camión.
 *
 * @returns {object} La pantalla.
 */
export default function AutonomiaPage() {
  const flota = useAutonomiaFlota()

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        titulo="Autonomía (MPG)"
        descripcion={`${flota.camiones.length} unidades. Rendimiento de las últimas ${REGISTROS_POR_CAMION} cargas de más de 100 galones: distancia entre galones.`}
        acciones={
          <Stack direction="row" spacing={1} alignItems="center">
            <Estado forma={FORMA_NIVEL[NIVEL_RENDIMIENTO.BAJO]}>{"< 4.5 bajo"}</Estado>
            <Estado forma={FORMA_NIVEL[NIVEL_RENDIMIENTO.REGULAR]}>4.5 – 5.5 regular</Estado>
            <Estado forma={FORMA_NIVEL[NIVEL_RENDIMIENTO.BUENO]}>{"> 5.5 bueno"}</Estado>
            <BotonActualizar onActualizar={() => flota.recargar()} actualizando={flota.recargando} />
          </Stack>
        }
      />
      <TablaAutonomia camiones={flota.camiones} cargando={flota.cargando} error={flota.mensajeError} />
    </Box>
  )
}
