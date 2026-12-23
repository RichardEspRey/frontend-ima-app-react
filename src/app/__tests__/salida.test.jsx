import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"

import { useAuthStore } from "../../entities/session"
import AppRouter from "../navigation/AppRouter"
import { QueryProvider } from "../providers/QueryProvider"
import { SessionProvider } from "../providers/SessionProvider"

vi.mock("../layout/DashboardLayout", () => ({ default: () => <p>La app</p> }))

beforeEach(() => {
  const Original = globalThis.Request
  vi.stubGlobal("Request", class extends Original {
    constructor(url, opciones) {
      super(url, { ...opciones, signal: undefined })
    }
  })
})

afterEach(() => {
  delete document.startViewTransition
  vi.unstubAllGlobals()
})

it("al salir, la pantalla de acceso ya está pintada cuando empieza el fundido", async () => {
  useAuthStore.setState({ user: { id: 1, name: "Persona 1", tipo_usuario: "admin" }, userPermissions: {} })
  window.location.hash = "#/home"
  render(<QueryProvider><SessionProvider><AppRouter /></SessionProvider></QueryProvider>)
  await screen.findByText("La app")

  let alEmpezar
  document.startViewTransition = (cambio) => {
    cambio()
    alEmpezar = document.body.textContent
    const listo = Promise.resolve()
    return { ready: listo, finished: listo, updateCallbackDone: listo }
  }
  useAuthStore.getState().logout()

  expect(alEmpezar).toContain("Contraseña")
  await vi.waitFor(() => expect(window.location.hash).toBe("#/login"))
})
