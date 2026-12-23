import { describe, expect, it, vi } from "vitest"
import { act, render } from "@testing-library/react"
import { useQueryClient } from "@tanstack/react-query"

import { useAuthStore } from "../../entities/session"
import { QueryProvider } from "../providers/QueryProvider"

const persona = (id) => ({ id, name: `Persona ${id}`, tipo_usuario: "admin", username: `p${id}` })

describe("entrar y salir", () => {
  it("no muestra la app hasta tener los permisos", async () => {
    let responder
    vi.stubGlobal("fetch", () => new Promise((resolver) => { responder = resolver }))
    useAuthStore.setState({ user: null, userPermissions: {} })

    const entrada = useAuthStore.getState().login(1, "Persona 1", "admin", "p1")
    await vi.waitFor(() => expect(responder).toBeTypeOf("function"))
    expect(useAuthStore.getState().user).toBeNull()

    const cuerpo = { status: "success", active: 1, features: [{ feature_key: "a", enabled: "1" }] }
    responder(new Response(JSON.stringify(cuerpo)))
    await entrada
    expect(useAuthStore.getState()).toMatchObject({ user: { id: 1 }, userPermissions: { a: true } })
    vi.unstubAllGlobals()
  })

  it("entra y sale con el fundido del navegador cuando existe", async () => {
    const listo = Promise.resolve()
    document.startViewTransition = vi.fn((cambio) => {
      cambio()
      return { ready: listo, finished: listo, updateCallbackDone: listo }
    })
    useAuthStore.setState({ user: persona(1), userPermissions: { a: true } })

    useAuthStore.getState().logout()
    expect(document.startViewTransition).toHaveBeenCalledOnce()
    expect(useAuthStore.getState()).toMatchObject({ user: null, userPermissions: {} })
    delete document.startViewTransition
  })
})

describe("la caché al cambiar de persona", () => {
  it("se vacía al salir, pero no al refrescar permisos", () => {
    let cliente
    const Espia = () => {
      cliente = useQueryClient()
      return null
    }
    useAuthStore.setState({ user: persona(1), userPermissions: {} })
    render(<QueryProvider><Espia /></QueryProvider>)

    cliente.setQueryData(["usuarios", "mi-perfil"], { nombre: "Persona 1" })
    act(() => useAuthStore.setState({ userPermissions: { a: true } }))
    expect(cliente.getQueryCache().getAll()).toHaveLength(1)

    act(() => useAuthStore.getState().logout())
    expect(cliente.getQueryCache().getAll()).toHaveLength(0)
  })
})
