import { useState } from "react"
import { TIPO_UNIDAD } from "../../entities/unit"
import { DialogoCalificacion } from "../../features/surveys"
import { AdminUnidades } from "../../features/units"

/**
 * Administrador de conductores: plantilla, vigencias, altas y bajas, y el detalle
 * de la calificación de cada uno al tocar su chip.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function ConductoresPage() {
  const [calificando, setCalificando] = useState(null)

  return (
    <>
      <AdminUnidades tipo={TIPO_UNIDAD.CONDUCTOR} onVerCalificacion={setCalificando} />
      <DialogoCalificacion
        sujetoId={calificando?.driver_id ? Number(calificando.driver_id) : null}
        nombre={calificando?.nombre}
        onCerrar={() => setCalificando(null)}
      />
    </>
  )
}
