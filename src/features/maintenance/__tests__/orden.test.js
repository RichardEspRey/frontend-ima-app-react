import { describe, expect, it } from "vitest"
import { conceptosDeGastos, cuerpoDelGasto, gastoEnBlanco, totalDeGastos } from "../model/orden"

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

describe("gastos agregados a una orden que ya existe", () => {
  const gasto = { id_gasto: "900", conceptos: [{ categoria: "4", descripcion: " Balatas ", precio_unitario: "50.5", cantidad: "2" }] }

  it("cada concepto conserva su gasto y no toca el inventario", () => {
    expect(conceptosDeGastos([gasto], [{ value: 4, label: "Refacciones" }])).toEqual([
      { id_articulo: null, tipo_detalle: "Gasto", descripcion: "Balatas", cantidad: 2, costo: 50.5, categoria: "Refacciones", id_gasto: "900" },
    ])
  })

  it("suma los gastos", () => {
    expect(totalDeGastos([gasto, gasto])).toBe(202)
  })
})
