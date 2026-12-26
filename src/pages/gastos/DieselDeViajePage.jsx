import { useRef, useState } from "react"
import { useParams } from "react-router-dom"

import {
  TIPO_REGISTRO,
  descriptorDe,
  useCambiarFuenteMargen,
  useCrearRegistroManual,
} from "../../entities/expense"
import {
  ModalDieselManual,
  RegistrosDeViaje,
  cargaEnBlanco,
  revisarCargaManual,
} from "../../features/expenses"
import { useAuthStore } from "../../entities/session"
import { nuevaClaveEnvio } from "../../shared/lib/claveEnvio"
import { useRevision } from "../../shared/lib/useRevision"
import { notify } from "../../shared/ui"

const DESCRIPTOR = descriptorDe(TIPO_REGISTRO.DIESEL)

/**
 * Las cargas de diesel de un viaje, con el alta manual.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function DieselDeViajePage() {
  const { tripId } = useParams()
  const { user: usuario } = useAuthStore()

  const [abierto, setAbierto] = useState(false)
  const [formulario, setFormulario] = useState(cargaEnBlanco)
  const [archivos, setArchivos] = useState([])
  const claveEnvio = useRef(nuevaClaveEnvio())

  const crear = useCrearRegistroManual(DESCRIPTOR.clave)
  const fuenteMargen = useCambiarFuenteMargen(DESCRIPTOR.clave, tripId)

  const cambiarFuenteMargen = (registro, usarFleetone) =>
    fuenteMargen.mutate(
      { id: registro.id, usarFleetone, actualizadoPor: usuario?.name || "Administrador" },
      { onError: (fallo) => notify.error(fallo) }
    )

  const revision = useRevision(revisarCargaManual(formulario))

  const cerrar = () => {
    setAbierto(false)
    claveEnvio.current = nuevaClaveEnvio()
    revision.reiniciar()
    setFormulario(cargaEnBlanco())
    setArchivos([])
  }

  const guardar = async () => {
    if (revision.hayErrores()) return

    try {
      const { ya_existia: yaExistia } = await crear.mutateAsync({
        registro: {
          clave_envio: claveEnvio.current,
          trip_id: tripId,
          ...formulario,
          fecha: formulario.fecha.replace("T", " "),
          created_by: usuario?.name || "Administrador",
          ...Object.fromEntries(archivos.map((archivo, i) => [`manualFiles[${i}]`, archivo])),
        },
      })
      await notify.exito(yaExistia ? "La carga ya estaba guardada; no se duplicó." : "Carga registrada.")
      cerrar()
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  return (
    <RegistrosDeViaje
      descriptor={DESCRIPTOR}
      onAlta={() => setAbierto(true)}
      onFuenteMargen={cambiarFuenteMargen}
    >
      <ModalDieselManual
        abierto={abierto}
        onCerrar={cerrar}
        formulario={formulario}
        onCampoChange={(campo, valor) => setFormulario((previo) => ({ ...previo, [campo]: valor }))}
        archivos={archivos}
        onArchivosChange={setArchivos}
        onGuardar={guardar}
        revision={revision}
        guardando={crear.isPending}
      />
    </RegistrosDeViaje>
  )
}
