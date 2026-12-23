import { useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { renderHook, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import { useAuthStore } from "../../../entities/session"
import { SesionProvider } from "../../../shared/auth"
import { useAvisosDerivados } from "../model/useAvisosDerivados"

const persona = { id: "7", tipo_usuario: "Administrativo" }
let respuestaDelServidor
const pedidas = []

/**
 * Envuelve el hook en un cliente de consultas propio de cada prueba.
 *
 * @param {object} props Propiedades del componente.
 * @param {object} props.children El árbol a envolver.
 * @returns {object} El proveedor con su cliente.
 */
function Envoltura({ children }) {
  const [cliente] = useState(() => new QueryClient())
  return (
    <QueryClientProvider client={cliente}>
      <SesionProvider usuario={persona}>{children}</SesionProvider>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  pedidas.length = 0
  useAuthStore.setState({ user: persona, userPermissions: {} })
  vi.stubGlobal("fetch", async (_url, { body }) => {
    const op = body instanceof FormData ? body.get("op") : new URLSearchParams(body).get("op")
    pedidas.push(op)
    if (op === "getMisAvisos") return new Response(respuestaDelServidor)
    if (op === "getMisCategorias") {
      return new Response(JSON.stringify({ status: "success", categorias: ["viaje_sin_diesel"] }))
    }
    const viaje = { trip_id: "9", nomenclatura: "9-US-26", fecha_utc: "2026-12-20 00:00:00" }
    return new Response(JSON.stringify({ status: "success", viajes: op === "getViajesSinDiesel" ? [viaje] : [], users: [] }))
  })
})

afterEach(() => vi.unstubAllGlobals())

describe("de dónde salen los avisos", () => {
  it("usa los del servidor y no consulta las fuentes", async () => {
    const aviso = { id: "sin-diesel-5", fuente: "sin-diesel", categoria: "viaje_sin_diesel", titulo: "Viaje sin diesel" }
    respuestaDelServidor = JSON.stringify({
      status: "success", firma: "a", categorias: ["viaje_sin_diesel"], al_dia: ["sin-diesel"], avisos: [aviso],
    })
    const { result } = renderHook(() => useAvisosDerivados(), { wrapper: Envoltura })
    await waitFor(() => expect(result.current.avisos.map((uno) => uno.id)).toEqual(["sin-diesel-5"]))
    expect(pedidas).not.toContain("getViajesSinDiesel")
    expect(pedidas).not.toContain("getMisCategorias")
  })

  it("si el servidor todavía no los da, los calcula como antes", async () => {
    respuestaDelServidor = ""
    const { result } = renderHook(() => useAvisosDerivados(), { wrapper: Envoltura })
    await waitFor(() => expect(result.current.avisos.map((uno) => uno.id)).toEqual(["sin-diesel-9"]))
  })
})
