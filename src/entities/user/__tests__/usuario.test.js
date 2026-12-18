import { describe, it, expect } from "vitest"
import {
  TIPO_USUARIO_API,
  esquemaUsuario,
  normalizarUsuarios,
  estaActivo,
  validarFormularioUsuario,
} from "../model/usuario"
import { ROLES } from "../../../shared/auth/roles"

const USUARIO_API = {
  id: "20",
  driver_id: null,
  name: "Angeles",
  user: "AngelesD",
  pass: "Angeles!",
  type: "Administrativo",
  active: "1",
}

describe("esquemaUsuario", () => {
  it("NUNCA deja pasar la contraseña, aunque la API la mande", () => {
    const u = esquemaUsuario.parse(USUARIO_API)
    expect(u).not.toHaveProperty("pass")
    expect(JSON.stringify(u)).not.toContain("Angeles!")
  })

  it("convierte los campos que PHP manda como cadena", () => {
    const u = esquemaUsuario.parse(USUARIO_API)
    expect(u.active).toBe(1)
    expect(u.id).toBe("20")
  })

  it("exige nombre: sin él la fila no se puede ni pintar", () => {
    expect(esquemaUsuario.safeParse({ id: "1", user: "x" }).success).toBe(false)
  })

  it("tolera driver_id nulo", () => {
    expect(esquemaUsuario.parse(USUARIO_API).driver_id).toBeNull()
  })
})

describe("normalizarUsuarios", () => {
  it("agrega el rol canónico a partir del type crudo", () => {
    const { usuarios } = normalizarUsuarios([
      { ...USUARIO_API, type: "Admin" },
      { ...USUARIO_API, id: "21", type: "Administrativo" },
      { ...USUARIO_API, id: "22", type: "Driver" },
    ])
    expect(usuarios.map((u) => u.rol)).toEqual([
      ROLES.ADMINISTRADOR,
      ROLES.ADMINISTRATIVO,
      ROLES.OPERADOR,
    ])
  })

  it("conserva el type crudo, porque es lo que viaja de vuelta al backend", () => {
    const { usuarios } = normalizarUsuarios([{ ...USUARIO_API, type: "Admin" }])
    expect(usuarios[0].type).toBe("Admin")
    expect(usuarios[0].rol).toBe(ROLES.ADMINISTRADOR)
  })

  it("trae el nombre del rol listo para mostrar", () => {
    const { usuarios } = normalizarUsuarios([{ ...USUARIO_API, type: "Driver" }])
    expect(usuarios[0].nombreRol).toBe("Operador")
  })

  it("el rol visible es Administrador para Admin y para quien entra al Gestor de accesos", () => {
    const { usuarios } = normalizarUsuarios([
      { id: "1", name: "A", type: "Admin" },
      { id: "2", name: "B", type: "Administrativo", gestiona_accesos: "1" },
      { id: "3", name: "C", type: "Administrativo", gestiona_accesos: "0" },
      { id: "4", name: "D", type: "Driver" },
    ])
    expect(usuarios.map((u) => u.rolVisible)).toEqual(["Administrador", "Administrador", "Usuario", "Operador"])
  })

  it("un type desconocido cae al rol de menor privilegio", () => {
    const { usuarios } = normalizarUsuarios([{ ...USUARIO_API, type: "Gerente" }])
    expect(usuarios[0].rol).toBe(ROLES.CONSULTA)
  })

  it("descarta las filas malas y cuenta cuántas", () => {
    const { usuarios, descartados } = normalizarUsuarios([USUARIO_API, { id: "9" }, null])
    expect(usuarios).toHaveLength(1)
    expect(descartados).toBe(2)
  })

  it("ninguna contraseña sobrevive a la normalización", () => {
    const { usuarios } = normalizarUsuarios([USUARIO_API, { ...USUARIO_API, id: "21" }])
    expect(JSON.stringify(usuarios)).not.toContain("Angeles!")
  })
})

describe("estaActivo", () => {
  it("acepta el 1 como número y como cadena", () => {
    expect(estaActivo({ active: 1 })).toBe(true)
    expect(estaActivo({ active: "1" })).toBe(true)
  })

  it("un usuario inactivo o ausente no está activo", () => {
    expect(estaActivo({ active: 0 })).toBe(false)
    expect(estaActivo(undefined)).toBe(false)
  })
})

describe("validarFormularioUsuario", () => {
  const base = { name: "Ana", user: "ana", type: TIPO_USUARIO_API.ADMINISTRATIVO }

  it("acepta un formulario completo", () => {
    expect(validarFormularioUsuario(base).valido).toBe(true)
  })

  it("exige nombre, usuario y tipo", () => {
    expect(validarFormularioUsuario({ ...base, name: "  " }).valido).toBe(false)
    expect(validarFormularioUsuario({ ...base, user: "" }).valido).toBe(false)
    expect(validarFormularioUsuario({ ...base, type: "" }).valido).toBe(false)
  })

  it("al EDITAR, la contraseña vacía es válida: significa no cambiarla", () => {
    expect(validarFormularioUsuario({ ...base, pass: "" }).valido).toBe(true)
  })

  it("al CREAR, la contraseña es obligatoria", () => {
    const r = validarFormularioUsuario({ ...base, pass: "" }, { esAlta: true })
    expect(r.valido).toBe(false)
    expect(r.mensaje).toMatch(/contraseña/i)
  })

  it("un usuario Driver necesita conductor asociado", () => {
    const sinConductor = { ...base, type: TIPO_USUARIO_API.DRIVER }
    expect(validarFormularioUsuario(sinConductor).valido).toBe(false)

    const conConductor = { ...sinConductor, driver_id: "7" }
    expect(validarFormularioUsuario(conConductor).valido).toBe(true)
  })

  it("los demás tipos no necesitan conductor", () => {
    expect(validarFormularioUsuario({ ...base, driver_id: "" }).valido).toBe(true)
  })
})

import { arbolMovil, grupoMovil, permisosMovilesPara } from "../model/usuario"

describe("permisosMovilesPara", () => {
  const moviles = [
    { feature_id: "1", feature_key: "nuevo_gasto" },
    { feature_id: "6", feature_key: "mis_viajes" },
    { feature_id: "7", feature_key: "mis_pagos" },
    { feature_id: "48", feature_key: "mobile_viajes_admin" },
  ]

  it("a un Driver solo le deja Mis viajes y Mis pagos", () => {
    expect(permisosMovilesPara(moviles, "Driver").map((p) => p.feature_key)).toEqual(["mis_viajes", "mis_pagos"])
  })

  it("a los demás tipos les quita Mis viajes y Mis pagos", () => {
    expect(permisosMovilesPara(moviles, "Administrativo").map((p) => p.feature_key)).toEqual(["nuevo_gasto", "mobile_viajes_admin"])
    expect(permisosMovilesPara(moviles, "Admin")).toHaveLength(2)
  })

  it("sin lista devuelve vacío", () => {
    expect(permisosMovilesPara(undefined, "Driver")).toEqual([])
  })
})

describe("arbolMovil", () => {
  const permisos = [
    { feature_key: "mobile_viajes_admin", name: "Administrador de viajes", module: "Administrador de Viajes", description: "Maestro" },
    { feature_key: "mobile_viajes_crear", name: "Crear viaje", module: "Administrador de Viajes" },
    { feature_key: "mobile_viajes_tab_despacho", name: "Ver Despacho", module: "Administrador de Viajes" },
    { feature_key: "nuevo_gasto", name: "Nuevo gasto", module: "Gastos" },
    { feature_key: "cotizador", name: "Cotizador", module: "Viajes" },
    { feature_key: "otro", name: "Otro", module: "Viajes" },
  ]

  it("cuelga del interruptor maestro los demás permisos de su módulo", () => {
    const [viajes] = arbolMovil(permisos)
    expect(viajes.featureKey).toBe("mobile_viajes_admin")
    expect(viajes.subItems.map((s) => s.featureKey)).toEqual(["mobile_viajes_crear", "mobile_viajes_tab_despacho"])
  })

  it("un módulo con un solo permiso queda como fila suelta", () => {
    expect(arbolMovil(permisos)[1]).toEqual({ name: "Nuevo gasto", featureKey: "nuevo_gasto", description: "nuevo_gasto" })
  })

  it("un módulo con varios permisos y sin maestro queda como grupo", () => {
    const grupo = arbolMovil(permisos)[2]
    expect(grupo.isGroupLabel).toBe(true)
    expect(grupo.subItems).toHaveLength(2)
  })

  it("sin lista devuelve vacío", () => {
    expect(arbolMovil(undefined)).toEqual([])
  })
})

describe("arbolMovil con grupos", () => {
  it("separa pestañas y permisos avanzados dentro del administrador de viajes, como en escritorio", () => {
    const modulo = "Administrador de Viajes"
    const [viajes] = arbolMovil([
      { feature_key: "mobile_viajes_admin", name: "Administrador de viajes", module: modulo },
      { feature_key: "mobile_viajes_crear", name: "Crear viaje", module: modulo },
      { feature_key: "mobile_viajes_invoice_fields", name: "Gestionar invoices", module: modulo },
      { feature_key: "mobile_viajes_tab_despacho", name: "Ver Despacho", module: modulo },
      { feature_key: "mobile_view_all_trips", name: "Visibilidad global de viajes", module: modulo },
      { feature_key: "mobile_viajes_tab_en_ruta", name: "Ver En Ruta", module: modulo },
    ])
    expect(viajes.subItems.map((s) => [s.featureKey, s.group])).toEqual([
      ["mobile_viajes_crear", undefined],
      ["mobile_viajes_tab_despacho", "Pestañas del Administrador de Viajes"],
      ["mobile_viajes_tab_en_ruta", "Pestañas del Administrador de Viajes"],
      ["mobile_viajes_invoice_fields", "Permisos Avanzados"],
      ["mobile_view_all_trips", "Permisos Avanzados"],
    ])
  })
})

describe("grupoMovil", () => {
  it("ubica invoices y visibilidad global en Permisos Avanzados", () => {
    expect(grupoMovil("mobile_viajes_invoice_fields")).toBe("Permisos Avanzados")
    expect(grupoMovil("mobile_view_all_trips")).toBe("Permisos Avanzados")
  })

  it("las pestañas van juntas y lo demás queda suelto", () => {
    expect(grupoMovil("mobile_viajes_tab_upcoming")).toBe("Pestañas del Administrador de Viajes")
    expect(grupoMovil("mobile_viajes_crear")).toBeNull()
  })
})
