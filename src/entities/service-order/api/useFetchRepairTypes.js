import { useQuery } from "@tanstack/react-query"

import { ENDPOINTS, postLista } from "../../../shared/api"

const VACIO = []

/**
 * Los tipos de reparación que se pueden elegir en una orden.
 *
 * @endpoint POST service_order.php · op=getRepairTypes
 * @returns {{repairTypes: Array}} Los tipos.
 */
export default function useFetchRepairTypes() {
  const { data } = useQuery({
    queryKey: ["ordenes-servicio", "tipos-reparacion"],
    queryFn: ({ signal }) => postLista(ENDPOINTS.serviceOrder, "getRepairTypes", { signal }),
    staleTime: 0,
  })
  return { repairTypes: data ?? VACIO }
}
