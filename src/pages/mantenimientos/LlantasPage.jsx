import { ModalEsquemaLlantas, TablaLlantas, useLlantas } from "../../features/llantas"
import { AvisoCarga, PAGE_SHELL_SX, PageHeader, Pestanas } from "../../shared/ui"
import { Alert, Box } from "../../shared/ui/piezas"

const PESTANAS = [
  { id: "camion", etiqueta: "Camiones" },
  { id: "caja", etiqueta: "Cajas" },
]

/**
 * Control de llantas: cuándo se cambió cada una y cuántas millas lleva.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function LlantasPage() {
  const llantas = useLlantas()

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        titulo="Control de llantas"
        descripcion="Fecha y millas recorridas desde el último cambio de cada llanta."
      />

      {llantas.esEjemplo && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Datos de ejemplo. Las unidades, fechas y millas no son reales, y los cambios que registres aquí no se guardan.
        </Alert>
      )}
      <AvisoCarga error={llantas.error} que="las llantas" hayDatos={llantas.hayDatos} onReintentar={llantas.recargar} />

      <Pestanas valor={llantas.tipo} onChange={llantas.setTipo} pestanas={PESTANAS} />

      <TablaLlantas
        filas={llantas.filas}
        cargando={llantas.cargando}
        fallo={Boolean(llantas.error)}
        onVerEsquema={llantas.abrir}
      />

      <ModalEsquemaLlantas
        unidad={llantas.abierta}
        guardando={llantas.guardando}
        ejemplo={llantas.esEjemplo}
        onCerrar={llantas.cerrar}
        onRegistrar={llantas.registrar}
      />
    </Box>
  )
}
