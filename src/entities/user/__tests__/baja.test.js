import { describe, it, expect } from "vitest"
import {
  esAdmin, fechaDeBaja, motivoParaNoDarDeBaja, motivoParaNoReactivar, motivoValido, sesionDadaDeBaja, textoDeBaja,
} from "../model/baja"

const richard = { id: "14", type: "Admin", active: 1 }
const israel = { id: "15", type: "Admin", active: 1 }
const mia = { id: "19", type: "Administrativo", active: 1 }
const sesionRichard = { id: "14", tipo_usuario: "Admin" }

describe("esAdmin", () => {
  it("reconoce al Admin por type o por tipo_usuario", () => {
    expect(esAdmin(richard)).toBe(true)
    expect(esAdmin(sesionRichard)).toBe(true)
    expect(esAdmin(mia)).toBe(false)
  })
})

describe("motivoParaNoDarDeBaja", () => {
  const todos = [richard, israel, mia]

  it("deja a un Admin dar de baja a otra persona", () => {
    expect(motivoParaNoDarDeBaja(sesionRichard, mia, todos)).toBeNull()
    expect(motivoParaNoDarDeBaja(sesionRichard, israel, todos)).toBeNull()
  })

  it("no deja a quien no es Admin ni darse de baja a sí mismo", () => {
    expect(motivoParaNoDarDeBaja({ id: "19", tipo_usuario: "Administrativo" }, israel, todos)).toMatch(/Solo un administrador/)
    expect(motivoParaNoDarDeBaja(sesionRichard, richard, todos)).toMatch(/ti mismo/)
  })

  it("no deja sin Admin activo y avisa si ya estaba de baja", () => {
    const conUnSoloAdmin = [richard, { ...israel, active: 0 }, mia]
    expect(motivoParaNoDarDeBaja({ id: "99", tipo_usuario: "Admin" }, richard, conUnSoloAdmin)).toMatch(/último Admin/)
    expect(motivoParaNoDarDeBaja(sesionRichard, { ...mia, active: 0 }, todos)).toMatch(/ya está dado de baja/)
  })
})

describe("motivoParaNoReactivar", () => {
  it("solo un Admin reactiva y solo cuentas dadas de baja", () => {
    expect(motivoParaNoReactivar(sesionRichard, { ...mia, active: 0 })).toBeNull()
    expect(motivoParaNoReactivar(sesionRichard, mia)).toMatch(/ya está activo/)
    expect(motivoParaNoReactivar({ id: "19", tipo_usuario: "Administrativo" }, { ...mia, active: 0 })).toMatch(/Solo un administrador/)
  })
})

describe("textos y respuestas", () => {
  it("pide un motivo de al menos tres letras", () => {
    expect(motivoValido("  ok ")).toBe(false)
    expect(motivoValido("Renunció")).toBe(true)
  })

  it("arma la fecha y quién sin correrla de día", () => {
    expect(fechaDeBaja("2026-12-15 23:40:00")).toMatch(/15/)
    expect(fechaDeBaja(null)).toBe("")
    expect(textoDeBaja({ baja_fecha: "2026-12-15 10:00:00", baja_por_nombre: "Richard" })).toMatch(/^Dado de baja el 15 .*2026 por Richard$/)
    expect(textoDeBaja({ active: 0 })).toBe("Dado de baja")
  })

  it("solo cierra la sesión cuando el servidor dice active 0", () => {
    expect(sesionDadaDeBaja({ status: "success", active: 0, features: [] })).toBe(true)
    expect(sesionDadaDeBaja({ status: "success", active: "1", features: [] })).toBe(false)
    expect(sesionDadaDeBaja({ status: "success", features: [] })).toBe(false)
    expect(sesionDadaDeBaja({ status: "error", active: 0 })).toBe(false)
  })
})
