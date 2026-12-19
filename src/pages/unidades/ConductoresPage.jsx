import { useState } from "react"
import { ENTIDAD_HISTORIAL, PERMISO_HISTORIAL } from "../../entities/audit"
import { TIPO_UNIDAD } from "../../entities/unit"
import { HistorialDialog } from "../../features/historial"
import { DialogoCalificacion } from "../../features/surveys"
import { AdminUnidades } from "../../features/units"
import { useAuthStore } from "../../store/useAuthStore"

/**
 * Administrador de conductores: plantilla, vigencias, altas y bajas, el detalle
 * de la calificación de cada uno al tocar su chip y, para quien ve la bitácora, su
 * historial.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function ConductoresPage() {
  const [calificando, setCalificando] = useState(null)
  const [historial, setHistorial] = useState(null)
  const permisos = useAuthStore((estado) => estado.userPermissions)
  const veHistorial = permisos?.[PERMISO_HISTORIAL] === true

  return (
    <>
      <AdminUnidades
        tipo={TIPO_UNIDAD.CONDUCTOR}
        onVerCalificacion={setCalificando}
        onHistorial={veHistorial ? setHistorial : undefined}
      />
      <DialogoCalificacion
        sujetoId={calificando?.driver_id ? Number(calificando.driver_id) : null}
        nombre={calificando?.nombre}
        onCerrar={() => setCalificando(null)}
      />
      <HistorialDialog
        entidad={historial ? ENTIDAD_HISTORIAL.OPERADOR : null}
        id={historial?.driver_id}
        titulo={historial?.nombre || "Operador"}
        onClose={() => setHistorial(null)}
      />
    </>
  )
}
