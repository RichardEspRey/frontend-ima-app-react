import { describe, expect, it, vi } from "vitest"
import { crearCandado } from "../candado"

describe("crearCandado", () => {
  it("ignora un segundo guardado mientras el primero sigue en curso", async () => {
    let terminar
    const tarea = vi.fn(() => new Promise((resolver) => { terminar = resolver }))
    const cambios = []
    const conCandado = crearCandado((valor) => cambios.push(valor))

    const primero = conCandado(tarea)
    await conCandado(tarea)
    expect(tarea).toHaveBeenCalledTimes(1)

    terminar()
    await primero
    expect(cambios).toEqual([true, false])
  })

  it("se libera si el guardado falla", async () => {
    const conCandado = crearCandado()
    await expect(conCandado(async () => { throw new Error("sin red") })).rejects.toThrow("sin red")
    await expect(conCandado(async () => "ok")).resolves.toBe("ok")
  })
})
