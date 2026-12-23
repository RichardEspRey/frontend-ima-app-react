import { Box, Typography } from "../../shared/ui/piezas"

import TablaReparaciones from "../../features/inspections/ui/TablaReparaciones"
import { PAGE_SHELL_SX, PAGE_TITLE_SX } from "../../shared/ui/estilos"
import { COLOR } from "../../shared/ui/tokens"

/**
 * Reparaciones en ruta: averías atendidas durante un viaje.
 *
 * Es el encabezado más la tabla. La tabla vive aparte porque Safety también la
 * monta, dentro de una pestaña que ya tiene su propio título.
 *
 * @returns {object} La pantalla.
 */
const ReparacionesRutaPage = () => (
  <Box sx={PAGE_SHELL_SX}>
    <Box sx={{ mb: 4 }}>
      <Typography
        variant="h4"
        component="h1"
        fontWeight={650}
        color={COLOR.TINTA}
        letterSpacing="-0.02em"
        sx={PAGE_TITLE_SX}
      >
        Reparaciones en carretera
      </Typography>
    </Box>

    <TablaReparaciones />
  </Box>
)

export default ReparacionesRutaPage
