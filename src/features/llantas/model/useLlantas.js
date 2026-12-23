import { useMemo, useState } from "react"

import {
  SON_DATOS_DE_EJEMPLO,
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
 * @returns {object} `{tipo, setTipo, filas, hayDatos, cargando, error, recargar, esEjemplo,
 *   abierta, abrir, cerrar, guardando, registrar}`.
 */
export function useLlantas() {
  const consulta = useUnidadesConLlantas()
  const { mutateAsync } = useRegistrarCambioDeLlantas()
  const { guardando, conCandado } = useGuardadoUnico()
  const [tipo, setTipo] = useState("camion")
  const [abiertaId, setAbiertaId] = useState(null)

  const unidades = consulta.data ?? SIN_UNIDADES
  const filas = useMemo(() => filasDeLlantas(unidades.filter((unidad) => unidad.tipo === tipo)), [unidades, tipo])

  const registrar = (unidad, posiciones) =>
    conCandado(async () => {
      try {
        await mutateAsync({ unidad, posiciones })
        if (SON_DATOS_DE_EJEMPLO) notify.aviso("Se ve en la pantalla, pero no se guardó.", "Cambio de ejemplo")
        else notify.exito("Cambio registrado")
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
    esEjemplo: SON_DATOS_DE_EJEMPLO,
    abierta: unidades.find((unidad) => unidad.id === abiertaId) ?? null,
    abrir: setAbiertaId,
    cerrar: () => setAbiertaId(null),
    guardando,
    registrar,
  }
}
