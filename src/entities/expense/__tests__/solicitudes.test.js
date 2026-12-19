import { describe, it, expect } from "vitest"
import { resumenDeGasto, validarMotivo } from "../model/solicitudes"

describe("validarMotivo", () => {
  it("pide un motivo con al menos 10 letras", () => {
    expect(validarMotivo("dup").ok).toBe(false)
    expect(validarMotivo("   ").error).toMatch(/al menos 10/)
  })

  it("limpia espacios de más", () => {
    expect(validarMotivo("  Gasto   duplicado  ")).toEqual({ ok: true, motivo: "Gasto duplicado" })
  })
})

describe("resumenDeGasto", () => {
  it("junta proveedor, fecha y monto", () => {
    expect(resumenDeGasto({ fecha: "2026-12-17", proveedor: "AutoZone", monto: 125.5, moneda: "USD" })).toBe(
      "AutoZone · 2026-12-17 · 125.50 USD",
    )
  })

  it("sin proveedor usa la descripción y en pesos dice MXN", () => {
    expect(resumenDeGasto({ fecha: "2026-12-08", descripcion: "Casetas", monto: 2997, moneda: "MXN" })).toBe(
      "Casetas · 2026-12-08 · 2,997.00 MXN",
    )
  })
})
