import { describe, expect, it } from "vitest"
import { cuerpoDelGasto, gastoEnBlanco } from "../model/orden"

describe("la clave del gasto que nace con la orden", () => {
  it("es distinta en cada gasto y la acepta el servidor", () => {
    const [uno, otro] = [gastoEnBlanco("2026-12-26"), gastoEnBlanco("2026-12-26")]
    expect(uno.clave).not.toBe(otro.clave)
    expect(uno.clave).toMatch(/^[A-Za-z0-9-]{8,64}$/)
  })

  it("va igual en cada intento", () => {
    const gasto = gastoEnBlanco("2026-12-26")
    const claves = [1, 2].map(() => cuerpoDelGasto({ ...gasto, pais: "US" }, { usuarioId: 1 }).clave_envio)
    expect(claves).toEqual([gasto.clave, gasto.clave])
  })
})
