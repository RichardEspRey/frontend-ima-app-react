import { afterEach, describe, expect, it, vi } from "vitest"
import { TIPO_REGISTRO, obtenerRegistros, obtenerTickets } from ".."

const responder = (cuerpo) => {
  global.fetch = vi.fn(async () => new Response(JSON.stringify(cuerpo), { status: 200 }))
}

afterEach(() => vi.restoreAllMocks())

describe("obtenerRegistros", () => {
  it("un viaje sin registros es una lista vacía, aunque la API responda error", async () => {
    responder({ status: "error", message: "Error al obtener registros" })
    await expect(obtenerRegistros({ tipo: TIPO_REGISTRO.GASTO, tripId: "9" })).resolves.toEqual([])
  })

  it("sin conexión sí falla", async () => {
    global.fetch = vi.fn(async () => { throw new TypeError("Failed to fetch") })
    await expect(obtenerRegistros({ tipo: TIPO_REGISTRO.GASTO, tripId: "9" })).rejects.toThrow()
  })
})

describe("obtenerTickets", () => {
  it.each([TIPO_REGISTRO.GASTO, TIPO_REGISTRO.DIESEL])("pide los de %s en `opcion`, que es lo que lee la API", async (tipo) => {
    responder({ status: "success", data: [] })
    await obtenerTickets({ tipo, id: "1", tripId: "2" })
    expect(global.fetch.mock.calls[0][1].body.get("opcion")).toBe(tipo)
  })
})
