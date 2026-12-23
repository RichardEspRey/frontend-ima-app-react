import { afterEach, describe, expect, it, vi } from "vitest"
import { confirmarFechaFutura } from "../confirmarFechaFutura"
import { notify } from "../notify"

const HOY = new Date(2026, 11, 22, 20)

afterEach(() => vi.restoreAllMocks())

describe("confirmarFechaFutura", () => {
  it("no pregunta por hoy ni por días pasados, aunque sea de noche", async () => {
    const confirmar = vi.spyOn(notify, "confirmar")
    const fechas = [new Date(2026, 11, 22), "2026-12-21"].map((fecha) => ({ etiqueta: "Fecha", fecha }))
    expect(await confirmarFechaFutura(fechas, HOY)).toBe(true)
    expect(confirmar).not.toHaveBeenCalled()
  })

  it("pregunta solo por la futura y respeta la respuesta", async () => {
    const confirmar = vi.spyOn(notify, "confirmar").mockResolvedValue(false)
    const fechas = [
      { etiqueta: "Fecha de ticket", fecha: new Date(2026, 11, 20) },
      { etiqueta: "Fecha contable", fecha: new Date(2027, 11, 20) },
    ]
    expect(await confirmarFechaFutura(fechas, HOY)).toBe(false)
    expect(confirmar.mock.calls[0][0].mensaje).toContain("Fecha contable: 20/12/2027")
    expect(confirmar.mock.calls[0][0].mensaje).not.toContain("ticket")
  })
})
