import { describe, it, expect, vi, beforeEach } from "vitest"

const post = vi.fn()
vi.mock("../../../shared/api", async (original) => ({ ...(await original()), post: (...args) => post(...args) }))

const { aplicarCambiosDeEvidencia, quitarEvidencias, subirEvidencias } = await import("../api/formularios")

beforeEach(() => post.mockReset())

describe("evidencias en formularios.php", () => {
  it("sube los archivos como documento[0], documento[1] con el tipo que espera PHP", async () => {
    post.mockResolvedValue({ status: "success" })
    const a = new File(["a"], "a.jpg", { type: "image/jpeg" })
    const b = new File(["b"], "b.pdf", { type: "application/pdf" })
    await subirEvidencias({ tipo: "gasto", id: "339", tripId: "651", archivos: [a, b] })
    const [, op, payload] = post.mock.calls[0]
    expect(op).toBe("tickets")
    expect(payload).toMatchObject({ tipo_gasto: "gastos", trip_id: "651", id_register: "339", "documento[0]": a, "documento[1]": b })
  })

  it("quita por id[0], id[1] y falla si alguno no se borró", async () => {
    post.mockResolvedValue({ status: "success", data: [{ id: 1, dbDeleted: true }, { id: 2, dbDeleted: false }] })
    await expect(quitarEvidencias({ tipo: "diesel", tripId: "660", ids: ["1", "2"] })).rejects.toThrow("No se pudieron quitar 1 de 2")
    const [, op, payload] = post.mock.calls[0]
    expect(op).toBe("delete_ticket")
    expect(payload).toMatchObject({ tipo_gasto: "diesel", trip_id: "660", "id[0]": "1", "id[1]": "2" })
  })

  it("sube antes de quitar y no llama al servidor si no hay nada", async () => {
    post.mockResolvedValue({ status: "success", data: [{ id: 5, dbDeleted: true }] })
    const archivo = new File(["x"], "x.png", { type: "image/png" })
    await aplicarCambiosDeEvidencia({ tipo: "diesel", id: "1502", tripId: "660", plan: { subir: [archivo], borrar: ["5"] } })
    expect(post.mock.calls.map((c) => c[1])).toEqual(["tickets", "delete_ticket"])

    post.mockReset()
    await aplicarCambiosDeEvidencia({ tipo: "diesel", id: "1502", tripId: "660", plan: { subir: [], borrar: [] } })
    expect(post).not.toHaveBeenCalled()
  })
})
