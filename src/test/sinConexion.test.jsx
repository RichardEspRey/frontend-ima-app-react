import { describe, expect, it, vi } from "vitest"
import { waitFor } from "@testing-library/react"
import { useAuthStore } from "../entities/session"
import { renderPantalla, sesionDePrueba } from "./utils"
import BitacoraPage from "../pages/bitacora/BitacoraPage"
import PagosConductoresPage from "../pages/finanzas/PagosConductoresPage"
import FinanzasPage from "../pages/finanzas/FinanzasPage"
import ExpenseManagerPage from "../pages/gastos/ExpenseManagerPage"
import TableroCombustiblePage from "../pages/unidades/TableroCombustiblePage"
import TablaInspecciones from "../features/inspections/ui/TablaInspecciones"

const PANTALLAS = [
  ["Bitácora", <BitacoraPage key="b" />, /No se pudieron cargar los registros/],
  ["Pago a operadores", <PagosConductoresPage key="p" />, /No se pudieron cargar los pagos/],
  ["Ventas", <FinanzasPage key="f" />, /No se pudieron cargar las ventas/],
  ["Administrador de gastos", <ExpenseManagerPage key="g" />, /No se pudieron cargar los gastos/],
  ["Tablero de combustible", <TableroCombustiblePage key="t" />, /No se pudieron cargar las unidades/],
  ["Inspecciones", <TablaInspecciones key="i" />, /No se pudieron cargar las inspecciones/],
]

describe("sin conexión, las pantallas lo dicen en vez de romperse o de decir «no hay»", () => {
  it.each(PANTALLAS)("%s", async (_nombre, pantalla, aviso) => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    sesionDePrueba()
    useAuthStore.setState({ userPermissions: { bitacora_ver: true } })
    global.fetch = vi.fn(() => Promise.reject(new TypeError("Failed to fetch")))
    const { container } = renderPantalla(pantalla)
    await waitFor(() => expect(container).toHaveTextContent(aviso))
    expect(container).not.toHaveTextContent(/No hay (pagos|registros|viajes|inspecciones|unidades)|No se encontraron/)
  })
})
