import { describe, expect, it, vi } from "vitest"
import { renderHook, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider, onlineManager, useQuery } from "@tanstack/react-query"
import { CONSULTA_DE_EDITOR } from "../queryClient"

describe("CONSULTA_DE_EDITOR", () => {
  it("pide de nuevo cada vez que se abre, pero no al volver la conexión", async () => {
    const cliente = new QueryClient({ defaultOptions: { queries: { staleTime: 300_000, gcTime: 600_000 } } })
    const wrapper = ({ children }) => <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
    const pedir = vi.fn(() => Promise.resolve({ version: pedir.mock.calls.length }))
    const abrir = () =>
      renderHook(() => useQuery({ queryKey: ["viaje", "1"], queryFn: pedir, ...CONSULTA_DE_EDITOR }), { wrapper })

    const primera = abrir()
    await waitFor(() => expect(primera.result.current.data).toEqual({ version: 1 }))
    onlineManager.setOnline(false)
    onlineManager.setOnline(true)
    await new Promise((listo) => setTimeout(listo, 20))
    expect(pedir).toHaveBeenCalledTimes(1)

    primera.unmount()
    await waitFor(() => expect(cliente.getQueryCache().getAll()).toHaveLength(0))
    const segunda = abrir()
    expect(segunda.result.current.data).toBeUndefined()
    await waitFor(() => expect(segunda.result.current.data).toEqual({ version: 2 }))
  })
})
