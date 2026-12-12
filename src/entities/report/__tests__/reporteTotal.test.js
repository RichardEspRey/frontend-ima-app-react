import { describe, expect, it } from "vitest"
import { fechaLarga, normalizarReporteTotal, rangoReporteValido, sumarMontos, totalesReporte } from "../model/reporteTotal"

describe("normalizarReporteTotal", () => {
  it("completa lo que falte con listas vacías y ventas en cero", () => {
    expect(normalizarReporteTotal(null)).toEqual({ ventas_totales: 0, gastos_operacion: [], gastos_administracion: [] })
    expect(normalizarReporteTotal({ ventas_totales: "1500.5" }).ventas_totales).toBe(1500.5)
  })
})

describe("totalesReporte", () => {
  it("resta a las ventas los gastos de operación y de administración", () => {
    const reporte = normalizarReporteTotal({
      ventas_totales: 1000,
      gastos_operacion: [{ concepto: "Diesel", monto: "300" }, { concepto: "Casetas", monto: 50 }],
      gastos_administracion: [{ id: 1, concepto: "Oficina", monto: 120, categorias: [] }],
    })
    expect(totalesReporte(reporte)).toEqual({ operacion: 350, administracion: 120, utilidad: 530 })
  })

  it("un monto que no es número cuenta como cero", () => {
    expect(sumarMontos([{ monto: "x" }, { monto: 5 }, null])).toBe(5)
  })
})

describe("fechaLarga", () => {
  it("escribe la fecha completa sin correrla de día", () => {
    expect(fechaLarga("2026-01-01")).toBe("1 de enero de 2026")
    expect(fechaLarga("2026-12-31")).toBe("31 de diciembre de 2026")
  })

  it("lo que no es fecha se devuelve igual", () => {
    expect(fechaLarga("ayer")).toBe("ayer")
    expect(fechaLarga(undefined)).toBe("")
  })
})

describe("rangoReporteValido", () => {
  it("pide las dos fechas y que el inicio no pase del fin", () => {
    expect(rangoReporteValido("2026-01-01", "2026-12-31")).toBe(true)
    expect(rangoReporteValido("2026-05-01", "2026-05-01")).toBe(true)
    expect(rangoReporteValido("2026-06-01", "2026-05-01")).toBe(false)
    expect(rangoReporteValido("", "2026-05-01")).toBe(false)
  })
})
