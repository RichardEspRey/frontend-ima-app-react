import { describe, it, expect } from "vitest"
import { formatoCalificacion, nivelCalificacion } from "../calificacion"

describe("formatoCalificacion", () => {
  it("muestra un decimal o raya si no hay", () => {
    expect(formatoCalificacion(4.256)).toBe("4.3")
    expect(formatoCalificacion(null)).toBe("—")
    expect(formatoCalificacion("x")).toBe("—")
  })
})

describe("nivelCalificacion", () => {
  it("clasifica el promedio", () => {
    expect(nivelCalificacion(4.8)).toBe("excelente")
    expect(nivelCalificacion(4)).toBe("bien")
    expect(nivelCalificacion(3)).toBe("regular")
    expect(nivelCalificacion(1.5)).toBe("mal")
    expect(nivelCalificacion(undefined)).toBe("sin")
  })
})
