import { afterEach, describe, expect, it, vi } from "vitest"
import {
  EVENTO_NOTIFICACIONES_LOCALES,
  contarOcultas,
  llaveOcultas,
  llaveVistas,
  restaurarOcultas,
} from "../model/estadoDeAvisos"
import { sinOcultas } from "../model/useCampanaNotificaciones"

describe("sinOcultas", () => {
  it("quita las que la persona ya abrió, sea BL o inspección", () => {
    const notificaciones = [{ id: 1 }, { id: "inspeccion-264-caja" }, { id: 3 }]
    const quedan = sinOcultas(notificaciones, new Set(["1", "inspeccion-264-caja"]))
    expect(quedan).toEqual([{ id: 3 }])
  })

  it("no quita nada si no se ha abierto ninguna", () => {
    expect(sinOcultas([{ id: 1 }], new Set())).toHaveLength(1)
  })
})

describe("llaveOcultas", () => {
  it("va por persona y no choca con la de leídas", () => {
    expect(llaveOcultas(14)).toBe("notificaciones-ocultas-14")
    expect(llaveOcultas(14)).not.toBe(llaveVistas(14))
  })
})

describe("restaurarOcultas", () => {
  afterEach(() => localStorage.clear())

  it("vacía las quitadas de esa persona y avisa a la campana", () => {
    localStorage.setItem(llaveOcultas(14), JSON.stringify(["1", "2"]))
    localStorage.setItem(llaveOcultas(15), JSON.stringify(["9"]))
    const escucha = vi.fn()
    window.addEventListener(EVENTO_NOTIFICACIONES_LOCALES, escucha)

    expect(contarOcultas(14)).toBe(2)
    restaurarOcultas(14)

    expect(contarOcultas(14)).toBe(0)
    expect(contarOcultas(15)).toBe(1)
    expect(escucha).toHaveBeenCalledTimes(1)
    window.removeEventListener(EVENTO_NOTIFICACIONES_LOCALES, escucha)
  })
})
