import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { usePlegable } from "../usePlegable"

describe("usePlegable", () => {
  it("empieza abierta y se pliega", () => {
    const { result } = renderHook(() => usePlegable(undefined))
    expect(result.current.abierta).toBe(true)
    act(() => result.current.alternar())
    expect(result.current.abierta).toBe(false)
    act(() => result.current.abrir())
    expect(result.current.abierta).toBe(true)
  })

  it("se abre sola con un error y no se pliega mientras siga", () => {
    const { result, rerender } = renderHook(({ errores }) => usePlegable(errores), { initialProps: { errores: { origin: null } } })
    act(() => result.current.alternar())
    expect(result.current.abierta).toBe(false)
    rerender({ errores: { origin: "Escribe la ciudad de origen." } })
    expect(result.current.abierta).toBe(true)
    act(() => result.current.alternar())
    expect(result.current.abierta).toBe(true)
    rerender({ errores: { origin: null } })
    expect(result.current.abierta).toBe(true)
  })
})
