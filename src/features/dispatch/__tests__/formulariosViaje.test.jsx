import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, screen } from "@testing-library/react"

import { FormulariosViaje } from "../ui/FormulariosViaje"
import { VARIANTES_FORMULARIO, faltanteDeEtapas } from "../model/variantes"
import { PAIS } from "../../../entities/dispatch"
import { renderPantalla, sesionDePrueba } from "../../../test/utils"

const { CRUCE, NORMAL_USA, NORMAL_MX } = VARIANTES_FORMULARIO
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

describe("faltanteDeEtapas", () => {
  const llena = { stageType: "x", company_id: 1, destination: "TX", warehouse_destination_id: 2 }
  const vacia = { stageType: "emptyMileage", origin: "", destination: "" }

  it("exige compañía, destino y bodega en una etapa con carga", () => {
    for (const v of [CRUCE, NORMAL_USA, NORMAL_MX]) {
      expect(faltanteDeEtapas([llena], v)).toBeNull()
      expect(faltanteDeEtapas([llena, { ...llena, company_id: null }], v)).toContain("2")
    }
  })

  it("solo el cruce exige la ruta de una etapa vacía", () => {
    expect(faltanteDeEtapas([vacia], CRUCE)).toContain("vacío")
    expect(faltanteDeEtapas([vacia], NORMAL_USA)).toBeNull()
    expect(faltanteDeEtapas([vacia], NORMAL_MX)).toBeNull()
  })
})
