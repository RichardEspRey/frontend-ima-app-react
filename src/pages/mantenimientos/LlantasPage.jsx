import { ModalEsquemaLlantas, TablaLlantas, useLlantas } from "../../features/llantas"
import { AvisoCarga, PAGE_SHELL_SX, PageHeader, Pestanas } from "../../shared/ui"
import { Box } from "../../shared/ui/piezas"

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
        onCerrar={llantas.cerrar}
        onRegistrar={llantas.registrar}
      />
    </Box>
  )
}
