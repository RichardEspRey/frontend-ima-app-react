import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { anotarReciente, configurarRecientes, guardarUltimo, leerRecientes, leerUltimo, separarRecientes } from "../recientes"

let datos
let usuario
beforeEach(() => {
  datos = {}
  usuario = 14
  vi.stubGlobal("localStorage", { getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = v; } })
  configurarRecientes({ obtenerUsuario: () => usuario })
})

afterEach(() => vi.unstubAllGlobals())

const opciones = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: `Camión ${i + 1}` }))

describe("recientes", () => {
  it("pone primero lo último, sin repetir y con tope de cinco", () => {
    [1, 2, 3, 4, 5, 6, 3].forEach((v) => anotarReciente("camiones", v))
    expect(leerRecientes("camiones")).toEqual(["3", "6", "5", "4", "2"])
    expect(leerRecientes("operadores")).toEqual([])
  })

  it("cada persona tiene los suyos", () => {
    anotarReciente("camiones", 1)
    usuario = 20
    expect(leerRecientes("camiones")).toEqual([])
  })

  it("separa las opciones sin duplicarlas y olvida las que ya no existen", () => {
    const { recientes, resto } = separarRecientes(opciones, ["99", "7", "2"])
    expect(recientes.map((o) => o.value)).toEqual([7, 2])
    expect(resto).toHaveLength(8)
  })

  it("en una lista corta no separa nada", () => {
    const cortas = opciones.slice(0, 8)
    expect(separarRecientes(cortas, ["1"])).toEqual({ recientes: [], resto: cortas })
  })

  it("ignora un guardado dañado", () => {
    datos.ima_recientes_14 = "{mal"
    expect(leerRecientes("camiones")).toEqual([])
    anotarReciente("camiones", 4)
    expect(leerRecientes("camiones")).toEqual(["4"])
  })
})

describe("último valor", () => {
  it("solo devuelve un valor permitido", () => {
    expect(leerUltimo("pais_gasto", ["MX", "US"])).toBeNull()
    guardarUltimo("pais_gasto", "MX")
    expect(leerUltimo("pais_gasto", ["MX", "US"])).toBe("MX")
    expect(leerUltimo("pais_gasto", ["US"])).toBeNull()
  })
})
