import { afterEach, describe, expect, it, vi } from "vitest"
import { act, screen, waitFor } from "@testing-library/react"

import TicketPagoPage from "../pages/finanzas/TicketPagoPage"
import { notify } from "../shared/ui"
import { opsLlamadas, renderPantalla, sesionDePrueba } from "./utils"

afterEach(() => vi.restoreAllMocks())

describe("autorizar un ticket de pago", () => {
  it("dos confirmaciones seguidas mandan un solo pago y bloquean el botón", async () => {
    sesionDePrueba()
    vi.spyOn(notify, "confirmar").mockResolvedValue(true)
    vi.spyOn(notify, "exito").mockResolvedValue()
    const responder = global.fetch.getMockImplementation()
    const ticket = { status: "success", data: { info_viaje: { driver_id: 8, trip_number: "5" }, stages: [], saved_data: null } }
    let terminar
    global.fetch.mockImplementation((url, init) =>
      init?.body?.get?.("op") === "send_ticket_pago"
        ? new Promise((resolver) => { terminar = () => resolver(responder(url, init)) })
        : init?.body?.get?.("op") === "get_ticket_pago"
          ? Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(ticket)) })
          : responder(url, init),
    )

    renderPantalla(<TicketPagoPage />, { path: "/ticketPayment/:trip_id", ruta: "/ticketPayment/5" })
    const boton = await screen.findByRole("button", { name: "Autorizar pago" })
    act(() => {
      boton.click()
      boton.click()
    })

    expect(await screen.findByRole("button", { name: "Autorizando…" })).toBeDisabled()
    const pagos = () => opsLlamadas(global.fetch).filter((op) => op === "send_ticket_pago")
    expect(pagos()).toHaveLength(1)

    terminar()
    await waitFor(() => expect(notify.exito).toHaveBeenCalled())
    expect(pagos()).toHaveLength(1)
  })
})
