import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { AvisoCarga } from "../AvisoCarga"

describe("AvisoCarga", () => {
  it("no pinta nada sin error ni cuando la petición solo se canceló", () => {
    const { container, rerender } = render(<AvisoCarga error={null} que="los gastos" />)
    expect(container).toBeEmptyDOMElement()
    rerender(<AvisoCarga error={new DOMException("cancelada", "AbortError")} que="los gastos" />)
    expect(container).toBeEmptyDOMElement()
  })

  it("dice que no cargó y deja reintentar", () => {
    const reintentar = vi.fn()
    render(<AvisoCarga error={new Error("x")} que="los gastos" onReintentar={reintentar} />)
    expect(screen.getByText("No se pudieron cargar los gastos.")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }))
    expect(reintentar).toHaveBeenCalledOnce()
  })

  it("con datos anteriores avisa que pueden estar atrasados", () => {
    render(<AvisoCarga error={new Error("x")} que="los gastos" hayDatos />)
    expect(screen.getByText(/pueden? estar atrasado/)).toBeInTheDocument()
  })
})
