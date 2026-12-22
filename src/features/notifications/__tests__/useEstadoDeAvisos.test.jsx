import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const servidor = { obtener: vi.fn(), enviar: vi.fn() }
vi.mock("../../../entities/notification", () => ({
  obtenerEstadoDeAvisos: (...args) => servidor.obtener(...args),
  guardarEstadoDeAvisos: (...args) => servidor.enviar(...args),
}))

const { useEstadoDeAvisos, ESPERA_ANTES_DE_ENVIAR_MS } = await import("../model/useEstadoDeAvisos")

describe("useEstadoDeAvisos", () => {
  beforeEach(() => {
    localStorage.clear()
    servidor.obtener.mockReset().mockResolvedValue({ leidos: ["del-otro"], ocultos: ["quitado"] })
    servidor.enviar.mockReset().mockResolvedValue({ status: "success" })
  })
  afterEach(() => localStorage.clear())

  it("trae lo que se marcó en otro navegador", async () => {
    const { result } = renderHook(() => useEstadoDeAvisos(7))
    await waitFor(() => expect(result.current.vistas.has("del-otro")).toBe(true))
    expect(result.current.ocultas.has("quitado")).toBe(true)
  })

  it("marca al instante y envía juntos los clics seguidos", async () => {
    const { result } = renderHook(() => useEstadoDeAvisos(7))
    await waitFor(() => expect(result.current.vistas.has("del-otro")).toBe(true))

    act(() => result.current.marcarLeidas([12]))
    expect(result.current.vistas.has("12")).toBe(true)
    act(() => result.current.quitar(["b"]))
    expect(servidor.enviar).not.toHaveBeenCalled()

    await waitFor(() => expect(servidor.enviar).toHaveBeenCalledTimes(1), { timeout: ESPERA_ANTES_DE_ENVIAR_MS + 1500 })
    expect(servidor.enviar).toHaveBeenCalledWith(7, [{ id: "12", leido: 1 }, { id: "b", oculto: 1 }])
  })

  it("sin el PHP en producción sigue funcionando por navegador", async () => {
    servidor.obtener.mockRejectedValue(new Error("404"))
    servidor.enviar.mockRejectedValue(new Error("404"))
    const { result, unmount } = renderHook(() => useEstadoDeAvisos(7))
    act(() => result.current.marcarLeidas(["a"]))
    await act(() => new Promise((listo) => setTimeout(listo, 50)))
    expect(result.current.vistas.has("a")).toBe(true)
    unmount()
    expect(renderHook(() => useEstadoDeAvisos(7)).result.current.vistas.has("a")).toBe(true)
  })

  it("al cambiar de persona no hereda lo de la anterior", async () => {
    servidor.obtener.mockImplementation(async (id) => ({ leidos: [`de-${id}`], ocultos: [] }))
    const { result, rerender } = renderHook(({ id }) => useEstadoDeAvisos(id), { initialProps: { id: 7 } })
    await waitFor(() => expect(result.current.vistas.has("de-7")).toBe(true))
    rerender({ id: 8 })
    await waitFor(() => expect(result.current.vistas.has("de-8")).toBe(true))
    expect(result.current.vistas.has("de-7")).toBe(false)
  })
})
