import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { CampoFecha, aTextoFecha, aFecha } from "../CampoFecha"

describe("aTextoFecha · la conversión que NO pasa por UTC", () => {
  it("respeta el día local sin importar la hora", () => {
    for (const hora of [0, 6, 12, 18, 20, 23]) {
      expect(aTextoFecha(new Date(2026, 8, 2, hora, 30))).toBe("2026-09-02")
    }
  })

  it("es lo contrario de lo que hacía toISOString a las 19:00", () => {
    const tarde = new Date(2026, 8, 2, 19, 0)
    const conUtc = tarde.toISOString().split("T")[0]

    expect(aTextoFecha(tarde)).toBe("2026-09-02")
    expect(conUtc).not.toBe("2026-09-02")
  })

  it("rellena con ceros el mes y el día", () => {
    expect(aTextoFecha(new Date(2026, 0, 5))).toBe("2026-01-05")
  })

  it("acepta un texto que ya viene del servidor", () => {
    expect(aTextoFecha("2026-09-02")).toBe("2026-09-02")
    expect(aTextoFecha("2026-09-02 13:45:00")).toBe("2026-09-02")
  })

  it("devuelve vacío para lo que no es una fecha", () => {
    expect(aTextoFecha(null)).toBe("")
    expect(aTextoFecha(undefined)).toBe("")
    expect(aTextoFecha("")).toBe("")
    expect(aTextoFecha(new Date("nada"))).toBe("")
  })
})

describe("aFecha · la vuelta, también local", () => {
  it("construye la fecha en hora local, no en UTC", () => {
    const d = aFecha("2026-09-02")

    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(8)
    expect(d.getDate()).toBe(2)
  })

  it("ida y vuelta conserva el día", () => {
    const original = new Date(2026, 8, 2, 20, 0)
    expect(aTextoFecha(aFecha(aTextoFecha(original)))).toBe("2026-09-02")
  })

  it("devuelve null cuando no hay nada", () => {
    expect(aFecha("")).toBeNull()
    expect(aFecha(null)).toBeNull()
  })
})

describe("CampoFecha · el contrato con react-datepicker", () => {
  it("entrega un objeto Date, no un texto", () => {
    const alCambiar = vi.fn()
    render(<CampoFecha value={null} onChange={alCambiar} label="Fecha" />)

    fireEvent.change(screen.getByLabelText("Fecha"), { target: { value: "2026-09-02" } })

    const entregado = alCambiar.mock.calls[0][0]
    expect(entregado).toBeInstanceOf(Date)
    expect(aTextoFecha(entregado)).toBe("2026-09-02")
  })

  it("entrega null al vaciar el campo", () => {
    const alCambiar = vi.fn()
    render(<CampoFecha value={new Date(2026, 8, 2)} onChange={alCambiar} label="Fecha" />)

    fireEvent.change(screen.getByLabelText("Fecha"), { target: { value: "" } })

    expect(alCambiar).toHaveBeenCalledWith(null)
  })

  it("muestra la fecha que se le da", () => {
    render(<CampoFecha value={new Date(2026, 8, 2)} onChange={() => {}} label="Fecha" />)
    expect(screen.getByLabelText("Fecha")).toHaveValue("2026-09-02")
  })

  it("acepta una fecha en texto, como llega del servidor", () => {
    render(<CampoFecha value="2026-09-02" onChange={() => {}} label="Fecha" />)
    expect(screen.getByLabelText("Fecha")).toHaveValue("2026-09-02")
  })

  it("se puede bloquear", () => {
    render(<CampoFecha value={null} onChange={() => {}} label="Fecha" disabled />)
    expect(screen.getByLabelText("Fecha")).toBeDisabled()
  })
})

describe("años a medio teclear", () => {
  it("conserva 0002, 0020 y 0202 sin saltar a 1900", () => {
    for (const texto of ["0002-12-05", "0020-12-05", "0202-12-05", "2024-02-29"]) {
      expect(aTextoFecha(aFecha(texto))).toBe(texto)
    }
  })
})
