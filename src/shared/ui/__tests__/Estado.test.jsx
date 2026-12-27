import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { Estado, Suelto } from "../Estado"

const pieza = (texto) => screen.getByText(texto).closest("[data-slot]")

describe("Estado", () => {
  it.each(["espera", "abierto", "mitad", "casi", "listo", "bien", "alerta", "error", "cancelado"])(
    "dibuja «%s» con su texto",
    (forma) => {
      const { container } = render(<Estado forma={forma}>Algo</Estado>)
      expect(pieza("Algo")).toHaveAttribute("data-forma", forma)
      expect(container.querySelector("svg").children.length).toBeGreaterThan(0)
    }
  )

  it("solo el error lleva el texto de color", () => {
    render(<><Estado forma="error">Error</Estado><Estado forma="cancelado">Cancelado</Estado></>)
    expect(pieza("Error").getAttribute("style")).toContain("--estatus-cancelled-texto")
    expect(pieza("Cancelado").getAttribute("style")).toBeNull()
  })

  it("el tono cambia el color del dibujo", () => {
    const { container } = render(<Estado forma="espera" tono="ambar">Pendiente</Estado>)
    expect(container.querySelector("svg").getAttribute("style")).toContain("--estatus-in-transit")
  })
})

describe("Suelto", () => {
  it("es texto normal", () => {
    render(<Suelto>MXN</Suelto>)
    expect(screen.getByText("MXN")).toHaveAttribute("data-slot", "suelto")
  })
})
