import { useMemo } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  CATALOGO_GASTOS,
  LLAVE_GASTOS,
  TIPO_GASTO_MANTENIMIENTO,
  crearGasto,
  useCatalogoGastos,
} from "../../../entities/expense"
import { useSesion } from "../../../shared/auth"
import { cuerpoDelGasto } from "./orden"

/**
 * Lo necesario para agregar gastos a una orden que ya existe.
 *
 * `registrar` da de alta los gastos antes de guardar la orden, para que lo peor que quede
 * si algo falla sea un gasto que sí se pagó. Un reintento no los duplica: cada gasto lleva
 * su clave de envío.
 *
 * @returns {{categorias: Array.<object>, registrar: Function}} Las categorías y `registrar(gastos)`, que los devuelve con su `id_gasto`.
 */
export function useGastosDeOrden() {
  const { usuario } = useSesion()
  const cliente = useQueryClient()
  const { data } = useCatalogoGastos(CATALOGO_GASTOS.CATEGORIAS)

  const categorias = useMemo(
    () => (data ?? []).filter((c) => String(c.id_tipo_gasto) === TIPO_GASTO_MANTENIMIENTO),
    [data],
  )

  const registrar = async (gastos) => {
    if (gastos.length === 0) return []
    const registrados = await Promise.all(
      gastos.map(async (gasto) => {
        const creado = await crearGasto(cuerpoDelGasto(gasto, { usuarioId: usuario?.id }))
        return { ...gasto, id_gasto: creado.id_gasto }
      }),
    )
    cliente.invalidateQueries({ queryKey: LLAVE_GASTOS })
    return registrados
  }

  return { categorias, registrar }
}
