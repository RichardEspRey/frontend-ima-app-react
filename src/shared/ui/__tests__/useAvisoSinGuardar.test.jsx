import { describe, expect, it } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { Link, RouterProvider, createMemoryRouter } from "react-router-dom"
import { AnfitrionAvisos } from "../avisos/AnfitrionAvisos"
import { useAvisoSinGuardar } from "../useAvisoSinGuardar"

function Captura({ cambios }) {
  useAvisoSinGuardar(cambios)
  return <Link to="/otra">Ir a otra</Link>
}

const montar = (cambios) =>
  render(
    <>
      <RouterProvider
        router={createMemoryRouter([
          { path: "/", element: <Captura cambios={cambios} /> },
          { path: "/otra", element: <p>Otra pantalla</p> },
        ])}
      />
      <AnfitrionAvisos />
    </>,
  )

describe("useAvisoSinGuardar", () => {
  it("sin cambios deja pasar", async () => {
    montar(0)
    fireEvent.click(screen.getByText("Ir a otra"))
    expect(await screen.findByText("Otra pantalla")).toBeInTheDocument()
  })

  it("con cambios pregunta, y «Seguir aquí» se queda", async () => {
    montar(2)
    fireEvent.click(screen.getByText("Ir a otra"))
    expect(await screen.findByText(/2 cambios sin guardar/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Seguir aquí" }))
    await waitFor(() => expect(screen.queryByText("¿Salir sin guardar?")).toBeNull())
    expect(screen.queryByText("Otra pantalla")).toBeNull()

    fireEvent.click(screen.getByText("Ir a otra"))
    fireEvent.click(await screen.findByRole("button", { name: "Salir sin guardar" }))
    expect(await screen.findByText("Otra pantalla")).toBeInTheDocument()
  })
})
