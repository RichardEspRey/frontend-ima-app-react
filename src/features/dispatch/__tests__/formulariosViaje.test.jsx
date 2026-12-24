import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, screen } from "@testing-library/react"

import { FormulariosViaje } from "../ui/FormulariosViaje"
import { PAIS } from "../../../entities/dispatch"
import { renderPantalla, sesionDePrueba } from "../../../test/utils"

const original = globalThis.fetch

beforeEach(() => {
  sesionDePrueba()
  globalThis.fetch = vi.fn(async () => ({
    ok: true, status: 200, text: async () => '{"status":"success","data":[]}', json: async () => ({ status: "success", data: [] }),
  }))
})
afterEach(() => {
  globalThis.fetch = original
})

const props = { tripNumber: "1050", tripYear: 2026, isTransnational: false, isContinuation: false }
const dibujar = (pais, pestana) =>
  renderPantalla(
    <FormulariosViaje
      pais={pais}
      pestana={pestana}
      onPestanaChange={() => {}}
      propsFormulario={{ key: "a", ...props, countryCode: pais }}
    />,
  )

describe("formulario de viaje por tipo", () => {
  it("el cruce pide documentación aduanal", () => {
    dibujar(PAIS.USA, 0)
    expect(screen.getByText("Documentación aduanal")).toBeTruthy()
    expect(screen.getByText("Arranca Con carga (cruce)")).toBeTruthy()
    expect(screen.getByText("Agregar cruce fronterizo")).toBeTruthy()
    expect(screen.getByText(/orden de retiro/i)).toBeTruthy()
  })

  it("Estados Unidos y México piden sus propios documentos", () => {
    const { unmount } = dibujar(PAIS.USA, 1)
    expect(screen.getByText(/ima invoice/i)).toBeTruthy()
    expect(screen.queryByText(/carta porte/i)).toBeNull()
    unmount()
    dibujar(PAIS.MEXICO, 0)
    expect(screen.getByText(/carta porte/i)).toBeTruthy()
    expect(screen.getByText("Agregar viaje")).toBeTruthy()
    expect(screen.queryByText(/ima invoice/i)).toBeNull()
  })

  it("agregar una etapa usa el tipo del viaje", () => {
    dibujar(PAIS.USA, 0)
    fireEvent.click(screen.getByText("Agregar cruce fronterizo"))
    expect(screen.getAllByText("Cruce fronterizo")).toHaveLength(2)
    fireEvent.click(screen.getByText("Agregar vacía"))
    expect(screen.getAllByText("Etapa vacía")).toHaveLength(1)
  })
})

describe("guardar un viaje incompleto", () => {
  const enviados = () => globalThis.fetch.mock.calls.filter(([, o]) => o?.body?.get?.("op") === "Alta")

  it("marca los campos que faltan y no manda nada", () => {
    dibujar(PAIS.USA, 1)
    expect(screen.queryByText("Elige la compañía.")).toBeNull()
    fireEvent.click(screen.getByText("GUARDAR VIAJE"))
    expect(screen.getByText("Elige la compañía.")).toBeTruthy()
    expect(screen.getByText("Elige la bodega de destino.")).toBeTruthy()
    expect(screen.getByText("Falta corregir 3 datos.")).toBeTruthy()
    fireEvent.change(screen.getByLabelText("Ciudad"), { target: { value: "Laredo" } })
    expect(screen.getByText("Falta corregir 2 datos.")).toBeTruthy()
    expect(enviados()).toHaveLength(0)
  })

  it("solo el cruce exige la ruta de una etapa vacía", () => {
    const { unmount } = dibujar(PAIS.USA, 0)
    fireEvent.click(screen.getByText("Arranca vacío"))
    fireEvent.click(screen.getByText("GUARDAR VIAJE"))
    expect(screen.getByText("Escribe la ciudad de origen.")).toBeTruthy()
    expect(enviados()).toHaveLength(0)
    unmount()
    dibujar(PAIS.MEXICO, 0)
    fireEvent.click(screen.getByText("Arranca vacío"))
    fireEvent.click(screen.getByText("GUARDAR VIAJE"))
    expect(screen.queryByText("Escribe la ciudad de origen.")).toBeNull()
  })
})
