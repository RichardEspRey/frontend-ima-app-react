import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { ProveedorTooltip } from "../../../shared/ui/controles/tooltip"
import { FilaOrden } from "../ui/FilaOrden"

describe("FilaOrden", () => {
  it.each([
    ["Abierta", "abierto"],
    ["Pendiente", "espera"],
    ["Completado", "listo"],
    ["Otro", "espera"],
  ])("pinta el estatus «%s»", (estatus, forma) => {
    const order = { id_orden: 7, estatus, fecha_orden: "2026-12-01", nombre_camion: "101", servicios: [] }
    render(
      <ProveedorTooltip>
        <table><tbody><FilaOrden order={order} onEdit={() => {}} onDelete={() => {}} /></tbody></table>
      </ProveedorTooltip>
    )
    expect(screen.getByText(estatus).closest("[data-slot]")).toHaveAttribute("data-forma", forma)
  })
})
