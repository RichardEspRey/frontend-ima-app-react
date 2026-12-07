import { describe, it, expect } from "vitest"
import { formatoCalificacion, nivelCalificacion } from "../calificacion"

describe("formatoCalificacion", () => {
  it("muestra un decimal o raya si no hay", () => {
    expect(formatoCalificacion(87.25)).toBe("87.3")
    expect(formatoCalificacion(null)).toBe("—")
    expect(formatoCalificacion("x")).toBe("—")
  })
})

describe("nivelCalificacion", () => {
  it("clasifica sobre 100 por omisión", () => {
    expect(nivelCalificacion(95)).toBe("excelente")
    expect(nivelCalificacion(75)).toBe("bien")
    expect(nivelCalificacion(50)).toBe("regular")
    expect(nivelCalificacion(30)).toBe("mal")
    expect(nivelCalificacion(undefined)).toBe("sin")
  })

  it("respeta otra base", () => {
    expect(nivelCalificacion(4.6, 5)).toBe("excelente")
  })
})
