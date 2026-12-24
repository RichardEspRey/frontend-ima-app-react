import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ModalProgramacion } from "../ui/ModalProgramacion"

const montar = () => {
  const onCampoChange = vi.fn()
  render(
    <ModalProgramacion
      abierto
      onCerrar={() => {}}
      formulario={{ operador_id: "", camion_id: "", company_id: "", caja_id: "", destino: "", salida: "" }}
      onCampoChange={onCampoChange}
      tipoCaja="interna"
      onTipoCajaChange={() => {}}
      tablero={{
        operadores: [{ driver_id: 7, nombre: "Operador Uno" }],
        camiones: [{ truck_id: 3, unidad: "T-3" }],
        cajas: [{ caja_id: 9, no_caja: "C-9" }],
        cajasExternas: [],
      }}
      opcionesCompania={[]}
      onCrearCompania={() => {}}
      onNuevaCajaExterna={() => {}}
      onGuardar={() => {}}
    />,
  )
  return onCampoChange
}

describe("ModalProgramacion", () => {
  it.each([
    ["Selecciona un operador", /Operador Uno/, "operador_id", "7"],
    ["Selecciona un camión", /T-3/, "camion_id", "3"],
    ["Selecciona una caja interna", /C-9/, "caja_id", expect.anything()],
  ])("«%s» ofrece sus opciones y entrega el id", async (vacio, opcion, campo, valor) => {
    const onCampoChange = montar()
    await userEvent.click(screen.getByText(vacio))
    await userEvent.click(await screen.findByRole("option", { name: opcion }))
    expect(onCampoChange).toHaveBeenCalledWith(campo, valor)
  })
})
