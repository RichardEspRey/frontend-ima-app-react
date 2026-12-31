import { useMemo, useState } from "react"

import { useAuthStore } from "../../../entities/session"
import {
  filasDeLlantas,
  useRegistrarCambioDeLlantas,
  useUnidadesConLlantas,
} from "../../../entities/tire"
import { useGuardadoUnico } from "../../../shared/lib/candado"
import { notify } from "../../../shared/ui"

const SIN_UNIDADES = []

/**
 * Todo el estado y los efectos del control de llantas.
 *
 * @returns {object} `{tipo, setTipo, filas, hayDatos, cargando, error, recargar,
 *   abierta, abrir, cerrar, guardando, registrar}`.
 */
export function useLlantas() {
  const usuarioId = useAuthStore((estado) => estado.user?.id)
  const consulta = useUnidadesConLlantas()
  const { mutateAsync } = useRegistrarCambioDeLlantas()
  const { guardando, conCandado } = useGuardadoUnico()
  const [tipo, setTipo] = useState("camion")
  const [abiertaId, setAbiertaId] = useState(null)

  const unidades = consulta.data ?? SIN_UNIDADES
  const filas = useMemo(() => filasDeLlantas(unidades.filter((unidad) => unidad.tipo === tipo)), [unidades, tipo])

  const registrar = (cambio) =>
    conCandado(async () => {
      try {
        await mutateAsync({ ...cambio, usuarioId })
        notify.exito("Cambio registrado")
        return true
      } catch (fallo) {
        notify.error(fallo, "No se pudo registrar el cambio")
        return false
      }
    })

  return {
    tipo,
    setTipo,
    filas,
    hayDatos: unidades.length > 0,
    cargando: consulta.isLoading,
    error: consulta.error,
    recargar: consulta.refetch,
    abierta: unidades.find((unidad) => unidad.id === abiertaId) ?? null,
    abrir: setAbiertaId,
    cerrar: () => setAbiertaId(null),
    guardando,
    registrar,
  }
}
