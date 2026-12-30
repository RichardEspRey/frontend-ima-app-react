import { useState } from "react"
import { Box } from "../../shared/ui/piezas"

import {
  FiltroCumplimiento,
  ModalDocumentoSafety,
  TablaCumplimiento,
  VISTA_CUMPLIMIENTO,
  useCumplimientoViajes,
} from "../../features/safety"
import TablaReparaciones from "../../features/inspections/ui/TablaReparaciones.jsx"
import TablaInspecciones from "../../features/inspections/ui/TablaInspecciones.jsx"
import { BotonActualizar, PAGE_SHELL_SX, PageHeader, Pestanas, Selector } from "../../shared/ui"

const PESTANAS = [
  { etiqueta: "Documentación" },
  { etiqueta: "Reparaciones en ruta" },
  { etiqueta: "Inspecciones operativas" },
]

const VISTAS = [
  { valor: VISTA_CUMPLIMIENTO.PENDIENTES, etiqueta: "Pendientes" },
  { valor: VISTA_CUMPLIMIENTO.COMPLETOS, etiqueta: "Completos" },
]

/**
 * Safety y cumplimiento: qué documentación falta en los viajes cerrados.
 *
 * La primera pestaña es la revisión de documentos de `features/safety`, con los viajes
 * pendientes o los completos; las otras dos, las tablas de reparaciones en ruta e inspecciones de
 * `features/inspections`, que también son pantallas propias de mantenimientos.
 *
 * @returns {object} La pantalla.
 */
export default function SafetyPage() {
  const [pestana, setPestana] = useState(0)
  const [vista, setVista] = useState(VISTA_CUMPLIMIENTO.PENDIENTES)
  const cumplimiento = useCumplimientoViajes(vista)
  const esCumplimiento = pestana === 0

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        titulo="Safety"
        acciones={
          esCumplimiento && (
            <BotonActualizar
              onActualizar={() => cumplimiento.recargar()}
              actualizando={cumplimiento.recargando}
            />
          )
        }
      />

      <Pestanas valor={pestana} onChange={setPestana} pestanas={PESTANAS} />

      {esCumplimiento && (
        <>
          <Box sx={{ mb: 2 }}>
            <Selector valor={vista} onChange={setVista} opciones={VISTAS} />
          </Box>
          <FiltroCumplimiento busqueda={cumplimiento.busqueda} onBuscar={cumplimiento.buscar} />
          <TablaCumplimiento
            viajes={cumplimiento.viajes}
            faltantes={cumplimiento.faltantes}
            mostrarFaltantes={vista === VISTA_CUMPLIMIENTO.PENDIENTES}
            cargando={cumplimiento.cargando}
            error={cumplimiento.mensajeError}
            onSubir={cumplimiento.subirDocumento}
            onVer={cumplimiento.verDocumento}
          />
          <ModalDocumentoSafety
            documento={cumplimiento.documento}
            onCerrar={cumplimiento.cerrarDocumento}
            onCambio={cumplimiento.refrescar}
          />
        </>
      )}

      {pestana === 1 && <TablaReparaciones />}
      {pestana === 2 && <TablaInspecciones />}
    </Box>
  )
}
