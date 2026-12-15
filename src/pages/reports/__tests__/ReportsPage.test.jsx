import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { screen, waitFor } from "@testing-library/react"
import ReportsPage from "../ReportsPage"
import { renderPantalla, sesionDePrueba, opsLlamadas } from "../../../test/utils"

const DATOS = {
  chart_finances: [
    { periodo: "2026-10", total_rate: "184780.00", total_paid: "181650.44" },
    { periodo: "2026-11", total_rate: "195309.32", total_paid: "50806.65" },
    { periodo: "2026-12", total_rate: "128470.00", total_paid: "4392.40" },
  ],
  chart_finances_rts: [{ periodo: "2026-11", total_rate: "162921.45", total_paid: "35686.05" }],
  chart_maintenance_costs: [
    { periodo: "0000-00", total: 518.57 },
    { periodo: "2026-10", total: 91179.8 },
    { periodo: "2026-11", total: 24481.61 },
  ],
  chart_diesel_table: [
    { anio: "2026", mes: "11", total_galones: "11961.04", total_monto: "65411.76", total_fleetone: "48025.99", avg_cost: "5.07" },
    { anio: "2026", mes: "10", total_galones: "12000.00", total_monto: "55000.00", total_fleetone: "50000.00", avg_cost: "4.60" },
  ],
  chart_diesel_cost: [{ id: "2026-W49", x: 529.74, y: 4.55 }, { id: "2026-W50", x: 127, y: 5.2 }],
}

describe("ReportsPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 11, 15))
    sesionDePrueba()
    global.fetch.mockImplementation((_url, init) => {
      const op = init?.body instanceof FormData ? init.body.get("op") : ""
      const cuerpo = { status: "success", data: DATOS[op] ?? [] }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(cuerpo),
        text: () => Promise.resolve(JSON.stringify(cuerpo)),
      })
    })
  })

  afterEach(() => vi.useRealTimers())

  it("pide las cinco gráficas y ya no las cargas sueltas de chart_diesel", async () => {
    renderPantalla(<ReportsPage />)
    await waitFor(() => expect(global.fetch).toHaveBeenCalled())
    const ops = opsLlamadas(global.fetch)
    expect(ops).toEqual(expect.arrayContaining([
      "chart_finances", "chart_finances_rts", "chart_maintenance_costs", "chart_diesel_table", "chart_diesel_cost",
    ]))
    expect(ops).not.toContain("chart_diesel")
  })

  it("arma los indicadores con el último mes cerrado", async () => {
    renderPantalla(<ReportsPage />)
    expect(await screen.findByText("$195,309")).toBeInTheDocument()
    expect(screen.getByText("Facturado · nov 26")).toBeInTheDocument()
    expect(screen.getByText("$24,482")).toBeInTheDocument()
    expect(screen.getByText("Diesel por galón · nov 26")).toBeInTheDocument()
    expect(screen.getAllByText("$5.07").length).toBeGreaterThan(0)
  })

  it("pinta la tabla de diesel con el total del rango", async () => {
    renderPantalla(<ReportsPage />)
    expect(await screen.findByText("$120,411.76")).toBeInTheDocument()
    expect(screen.getByText("$98,025.99")).toBeInTheDocument()
    expect(screen.queryByText("0000-00")).not.toBeInTheDocument()
  })
})
