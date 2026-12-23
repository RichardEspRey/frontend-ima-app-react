import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, renderHook } from "@testing-library/react"
import { useValorRetrasado } from "../useValorRetrasado"

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe("useValorRetrasado", () => {
  it("solo entrega el último valor cuando se deja de escribir", () => {
    const { result, rerender } = renderHook(({ texto }) => useValorRetrasado(texto, 300), {
      initialProps: { texto: "" },
    })
    for (const texto of ["L", "La", "Lar"]) {
      rerender({ texto })
      act(() => vi.advanceTimersByTime(100))
      expect(result.current).toBe("")
    }
    act(() => vi.advanceTimersByTime(300))
    expect(result.current).toBe("Lar")
  })
})
