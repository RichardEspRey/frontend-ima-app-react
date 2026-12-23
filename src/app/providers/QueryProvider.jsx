import { useEffect, useState } from "react"
import { QueryClientProvider } from "@tanstack/react-query"
import { crearQueryClient } from "../../shared/api"
import { useAuthStore } from "../../entities/session"
import { avisarDeFallo } from "../erroresGlobales"

/**
 * Monta el cliente de TanStack Query para toda la app.
 *
 * El cliente se crea con `useState` y no como constante de módulo para que cada
 * montaje tenga el suyo: una caché compartida entre tests los vuelve
 * dependientes del orden en que corren.
 *
 * Aquí es donde la capa de API se entera de cómo avisar: `crearQueryClient` no
 * conoce la UI, así que recibe la función en vez de importarla.
 *
 * La caché se vacía al cambiar de persona. Mi perfil, los KPIs y los avisos dependen
 * de quién pide, y sin esto quien entraba después en la misma computadora veía los de
 * la persona anterior durante unos minutos.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.children Árbol de la aplicación.
 * @returns {object} El proveedor con sus hijos dentro.
 */
export function QueryProvider({ children }) {
  const [cliente] = useState(() => crearQueryClient({ alFallar: avisarDeFallo }))

  useEffect(
    () =>
      useAuthStore.subscribe((estado, anterior) => {
        if (estado.user?.id !== anterior.user?.id) cliente.clear()
      }),
    [cliente],
  )

  return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
}
