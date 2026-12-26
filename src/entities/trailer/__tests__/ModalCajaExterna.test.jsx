import { expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"

import { ModalCajaExterna } from ".."

it("reintentar repite la clave, y volver a abrir la ventana la cambia", async () => {
  const onSave = vi.fn()
  const ventana = (isOpen) => <ModalCajaExterna isOpen={isOpen} onClose={() => {}} onSave={onSave} />
  const { rerender } = render(ventana(true))
  const guardar = () => fireEvent.click(screen.getByRole("button", { name: "Guardar" }))

  fireEvent.change(screen.getByLabelText(/Número de caja/), { target: { value: "A1" } })
  fireEvent.change(screen.getByLabelText(/Número de VIN/), { target: { value: "V1" } })
  guardar()
  guardar()

  rerender(ventana(false))
  rerender(ventana(true))
  await screen.findByRole("button", { name: "Guardar" })
  guardar()

  const claves = onSave.mock.calls.map(([datos]) => datos.clave_envio)
  expect(claves[0]).toMatch(/^[A-Za-z0-9-]{8,64}$/)
  expect(claves[1]).toBe(claves[0])
  expect(claves[2]).not.toBe(claves[0])
})
