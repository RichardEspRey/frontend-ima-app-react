import { describe, it, expect } from "vitest"
import { puntosRadar, radioDeValor, verticeRadar } from "../radar"

describe("verticeRadar", () => {
  it("el primer eje va arriba y el segundo, con cuatro, a la derecha", () => {
    const arriba = verticeRadar(0, 4, 10, 50)
    expect(arriba.x).toBeCloseTo(50)
    expect(arriba.y).toBeCloseTo(40)
    const derecha = verticeRadar(1, 4, 10, 50)
    expect(derecha.x).toBeCloseTo(60)
    expect(derecha.y).toBeCloseTo(50)
  })
})

describe("radioDeValor", () => {
  it("1 es el centro y 5 la punta; fuera de escala se acota; sin dato, centro", () => {
    expect(radioDeValor(1, 100)).toBe(0)
    expect(radioDeValor(3, 100)).toBe(50)
    expect(radioDeValor(5, 100)).toBe(100)
    expect(radioDeValor(9, 100)).toBe(100)
    expect(radioDeValor(null, 100)).toBe(0)
  })
})

describe("puntosRadar", () => {
  it("sirve para cualquier número de ejes y conserva sus datos", () => {
    const puntos = puntosRadar([1, 2, 3, 4, 5].map((n) => ({ clave: n, valor: 5 })), 10, 0)
    expect(puntos).toHaveLength(5)
    expect(puntos[2].clave).toBe(3)
    puntos.forEach((p) => expect(Math.hypot(p.x, p.y)).toBeCloseTo(10))
  })
})
