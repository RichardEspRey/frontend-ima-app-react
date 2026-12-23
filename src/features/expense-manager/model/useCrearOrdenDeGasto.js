import { useMutation, useQueryClient } from "@tanstack/react-query"
import { LLAVE_MANTENIMIENTO, crearOrden } from "../../../entities/maintenance-point"
import { LLAVE_ORDENES, serviciosDeOrden } from "../../../entities/service-order"

/**
 * Levanta la orden de un gasto ya guardado y refresca órdenes, pendientes y etiquetas.
 *
 * Recibe `{orden, conceptos, idGasto, usuarioId}` y entrega la respuesta con su `id_orden`.
 *
 * @returns {object} El resultado de `useMutation`.
 */
export function useCrearOrdenDeGasto() {
  const cliente = useQueryClient()

  return useMutation({
    mutationFn: ({ orden, conceptos, idGasto, usuarioId }) =>
      crearOrden({
        unidadTipo: orden.unidadTipo,
        unidadId: orden.unidadId,
        fecha: orden.fecha,
        servicios: serviciosDeOrden(orden, conceptos, idGasto),
        usuarioId,
        idGastoOrigen: idGasto,
        claveEnvio: orden.clave,
      }),
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: LLAVE_MANTENIMIENTO })
      cliente.invalidateQueries({ queryKey: LLAVE_ORDENES })
    },
  })
}
