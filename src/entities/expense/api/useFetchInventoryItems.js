import { useQuery } from "@tanstack/react-query"

import { CATALOGO_GASTOS, obtenerCatalogo } from "./gastos"

const VACIO = []

/**
 * Los artículos del inventario con su existencia, para armar una orden.
 *
 * Se piden de nuevo cada vez que se abre la pantalla: la existencia cambia con
 * cada orden y una lista guardada dejaría elegir piezas que ya no hay.
 *
 * @returns {{inventoryItems: Array, loading: boolean}} Los artículos y si están llegando.
 */
export default function useFetchInventoryItems() {
  const { data, isLoading } = useQuery({
    queryKey: ["gastos", "existencias"],
    queryFn: ({ signal }) => obtenerCatalogo(CATALOGO_GASTOS.INVENTARIO, { signal }),
    staleTime: 0,
  })
  return { inventoryItems: data ?? VACIO, loading: isLoading }
}
