import { describe, it, expect } from "vitest"
import { planDeEvidencias, textoDeCambios } from "../model/evidencias"

const tickets = [{ id: "5125" }, { id: "5126" }, { id: "5127" }]

describe("planDeEvidencias", () => {
  it("sin cambios no hace nada", () => {
    expect(planDeEvidencias({ tickets })).toEqual({ borrar: [], subir: [], quedan: 3, hayCambios: false })
  })

  it("quitar uno y reemplazar otro: borra dos y sube uno", () => {
    const nuevo = { name: "nuevo.jpg" }
    const plan = planDeEvidencias({ tickets, quitados: ["5125", 5126], nuevos: [{ archivo: nuevo, reemplazaA: "5126" }] })
    expect(plan.borrar).toEqual(["5125", "5126"])
    expect(plan.subir).toEqual([nuevo])
    expect(plan.quedan).toBe(2)
    expect(plan.hayCambios).toBe(true)
  })

  it("no intenta borrar ids que no son de este registro ni repetidos", () => {
    expect(planDeEvidencias({ tickets, quitados: ["999", "5127", "5127"] }).borrar).toEqual(["5127"])
  })
})

describe("textoDeCambios", () => {
  it("describe los cambios para el mensaje", () => {
    expect(textoDeCambios({ borrar: ["1"], subir: [1, 2] })).toBe("2 archivos nuevos y 1 archivo quitado")
  })
})
