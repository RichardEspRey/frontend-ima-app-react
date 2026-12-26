import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { fireEvent, screen, waitFor } from "@testing-library/react"

import DieselDeViajePage from "../DieselDeViajePage"
import { cerrarAbierto } from "../../../shared/ui/avisos/cola"
import { renderPantalla, sesionDePrueba } from "../../../test/utils"

const original = globalThis.fetch
const altas = () =>
  globalThis.fetch.mock.calls.map(([, o]) => o?.body).filter((cuerpo) => cuerpo?.get?.("op") === "add_manual_diesel")

let conectado

beforeEach(() => {
  sesionDePrueba()
  conectado = false
  globalThis.fetch = vi.fn(async (_url, opciones) => {
    if (opciones?.body?.get?.("op") === "add_manual_diesel" && !conectado) throw new TypeError("Failed to fetch")
    return { ok: true, status: 200, text: async () => '{"status":"success","id":[],"data":[]}' }
  })
})
afterEach(() => {
  globalThis.fetch = original
})

const abrirYLlenar = async () => {
  fireEvent.click(await screen.findByRole("button", { name: /manual|agregar|registrar/i }))
  for (const [campo, valor] of [[/^Odómetro/, "100"], [/^Galones/, "50"], [/^Monto total/, "200"]]) {
    fireEvent.change(await screen.findByLabelText(campo), { target: { value: valor } })
  }
}
const guardar = () => fireEvent.click(screen.getByRole("button", { name: "Guardar" }))

it("reintentar una carga manda la misma clave, y otra carga una distinta", async () => {
  renderPantalla(<DieselDeViajePage />, { path: "/diesel/:tripId", ruta: "/diesel/5" })
  await abrirYLlenar()
  guardar()
  await waitFor(() => expect(altas()).toHaveLength(1))
  await waitFor(() => expect(screen.getByRole("button", { name: "Guardar" }).disabled).toBe(false))

  conectado = true
  guardar()
  await waitFor(() => expect(altas()).toHaveLength(2))
  await waitFor(() => {
    cerrarAbierto()
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull()
  })

  await abrirYLlenar()
  guardar()
  await waitFor(() => expect(altas()).toHaveLength(3))

  const claves = altas().map((cuerpo) => cuerpo.get("clave_envio"))
  expect(claves[0]).toMatch(/^[A-Za-z0-9-]{8,64}$/)
  expect(claves[1]).toBe(claves[0])
  expect(claves[2]).not.toBe(claves[0])
})
