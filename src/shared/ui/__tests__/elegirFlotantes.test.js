import { describe, expect, it } from "vitest"
import { elegirFlotantes } from "../avisos/cola"

const aviso = (id, icono = "info") => ({ id, icono })

describe("elegirFlotantes", () => {
  it("pinta todos cuando son pocos", () => {
    const pocos = [aviso(1), aviso(2)]
    expect(elegirFlotantes(pocos)).toEqual({ visibles: pocos, ocultos: 0 })
  })

  it("deja los más recientes y dice cuántos faltan", () => {
    const { visibles, ocultos } = elegirFlotantes([1, 2, 3, 4, 5].map((id) => aviso(id)))
    expect(visibles.map((a) => a.id)).toEqual([3, 4, 5])
    expect(ocultos).toBe(2)
  })

  it("no esconde un fallo detrás de avisos informativos", () => {
    const { visibles } = elegirFlotantes([aviso(1, "error"), aviso(2), aviso(3), aviso(4), aviso(5)])
    expect(visibles.map((a) => a.id)).toEqual([1, 4, 5])
  })
})
