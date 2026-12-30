import { useNavigate } from "react-router-dom"
import { Box, Button, Stack } from "../../shared/ui/piezas"
import { ArrowBack as ArrowBackIcon } from "../../shared/ui/iconos"
import { PERMISOS, usePermisos } from "../../shared/auth"

import { TablaAutonomia, useAutonomiaFlota } from "../../features/autonomia"
import { NIVEL_RENDIMIENTO, REGISTROS_POR_CAMION } from "../../entities/autonomy"
import { FORMA_NIVEL } from "../../features/autonomia/ui/coloresRendimiento"
import { BotonActualizar, GHOST_BTN_SX, PAGE_SHELL_SX, PageHeader } from "../../shared/ui"
import { Estado } from "../../shared/ui/Estado"

/**
 * Rendimiento de la flota: millas por galón de cada camión. Se abre desde Preventivos.
 *
 * @returns {object} La pantalla.
 */
export default function AutonomiaPage() {
  const navigate = useNavigate()
  const { can } = usePermisos()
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
            {can(PERMISOS.MANT_AFINACIONES) && (
              <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate("/afinaciones")} sx={GHOST_BTN_SX}>
                Volver a preventivos
              </Button>
            )}
          </Stack>
        }
      />
      <TablaAutonomia camiones={flota.camiones} cargando={flota.cargando} error={flota.mensajeError} />
    </Box>
  )
}
