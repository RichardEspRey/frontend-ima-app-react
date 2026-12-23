import { describe, expect, it } from "vitest"
import { act, render } from "@testing-library/react"
import { useQueryClient } from "@tanstack/react-query"

import { useAuthStore } from "../../entities/session"
import { QueryProvider } from "../providers/QueryProvider"

const persona = (id) => ({ id, name: `Persona ${id}`, tipo_usuario: "admin", username: `p${id}` })

describe("la sesión guardada", () => {
  it("no revive un inicio de sesión a medias", async () => {
    localStorage.setItem(
      "auth-storage",
      JSON.stringify({ state: { user: persona(1), userPermissions: { a: true }, loading: true }, version: 0 }),
    )
    await useAuthStore.persist.rehydrate()

    expect(useAuthStore.getState()).toMatchObject({ loading: false, userPermissions: { a: true } })
    expect(useAuthStore.getState().user.id).toBe(1)
  })

  it("no guarda en disco que estaba cargando", () => {
    useAuthStore.setState({ user: persona(1), loading: true })
    expect(JSON.parse(localStorage.getItem("auth-storage")).state).not.toHaveProperty("loading")
  })
})

describe("la caché al cambiar de persona", () => {
  it("se vacía al salir, pero no al refrescar permisos", () => {
    let cliente
    const Espia = () => {
      cliente = useQueryClient()
      return null
    }
    useAuthStore.setState({ user: persona(1), userPermissions: {}, loading: false })
    render(<QueryProvider><Espia /></QueryProvider>)

    cliente.setQueryData(["usuarios", "mi-perfil"], { nombre: "Persona 1" })
    act(() => useAuthStore.setState({ userPermissions: { a: true } }))
    expect(cliente.getQueryCache().getAll()).toHaveLength(1)

    act(() => useAuthStore.getState().logout())
    expect(cliente.getQueryCache().getAll()).toHaveLength(0)
  })
})
