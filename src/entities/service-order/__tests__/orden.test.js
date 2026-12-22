import { describe, it, expect } from "vitest"
import { readFileSync } from "node:fs"
import {
  ESTATUS_ORDEN,
  DETALLE_MANO_DE_OBRA,
  esquemaOrden,
  esquemaOrdenCompleta,
  origenDeServicio,
  separarManoDeObra,
  totalDeConceptos,
  normalizarOrdenes,
  nombreUnidad,
  etiquetaUnidad,
  estaAbierta,
  resumenServicios,
  todoCompletado,
} from "../model/orden"

const REAL = JSON.parse(
  readFileSync("src/entities/service-order/__tests__/fixtures/getAllOrdersWithDetails.json", "utf8"),
)

const ORDEN_API = {
  id_orden: "353",
  fecha_orden: "2026-06-22",
  estatus: "Abierta",
  truck_id: "12",
  tipo_cambio: null,
  nombre_camion: "11",
  servicios: [],
}

describe("esquemaOrden", () => {
  it("convierte los ids que PHP manda como número o cadena", () => {
    const o = esquemaOrden.parse(ORDEN_API)
    expect(o.id_orden).toBe("353")
    expect(o.truck_id).toBe("12")
  })

  it("tolera tipo_cambio nulo: son las órdenes en pesos", () => {
    expect(esquemaOrden.parse(ORDEN_API).tipo_cambio).toBeNull()
  })

  it("recorta la hora de la fecha de orden", () => {
    expect(esquemaOrden.parse({ ...ORDEN_API, fecha_orden: "2026-06-22 09:00:00" }).fecha_orden)
      .toBe("2026-06-22")
  })

  it("una orden sin servicios da lista vacía, no undefined", () => {
    const { servicios } = esquemaOrden.parse({ ...ORDEN_API, servicios: undefined })
    expect(servicios).toEqual([])
  })
})

describe("resumenServicios", () => {
  const con = (...estatus) => ({ servicios: estatus.map((e) => ({ estatus: e })) })

  it("cuenta completados y pendientes", () => {
    const r = resumenServicios(con("Completado", "Abierta", "Pendiente"))
    expect(r).toEqual({ total: 3, completados: 1, pendientes: 2 })
  })

  it("una orden sin servicios da ceros, no NaN", () => {
    expect(resumenServicios({})).toEqual({ total: 0, completados: 0, pendientes: 0 })
    expect(resumenServicios(undefined)).toEqual({ total: 0, completados: 0, pendientes: 0 })
  })
})

describe("todoCompletado", () => {
  it("es cierto solo si hay servicios y todos están completos", () => {
    expect(todoCompletado({ servicios: [{ estatus: "Completado" }] })).toBe(true)
    expect(todoCompletado({ servicios: [{ estatus: "Completado" }, { estatus: "Abierta" }] })).toBe(false)
  })

  it("una orden SIN servicios no cuenta como completada", () => {
    expect(todoCompletado({ servicios: [] })).toBe(false)
  })
})

describe("estaAbierta", () => {
  it("solo las completadas dejan de estar abiertas", () => {
    expect(estaAbierta({ estatus: ESTATUS_ORDEN.ABIERTA })).toBe(true)
    expect(estaAbierta({ estatus: ESTATUS_ORDEN.PENDIENTE })).toBe(true)
    expect(estaAbierta({ estatus: ESTATUS_ORDEN.COMPLETADO })).toBe(false)
  })
})

describe("contra la respuesta real de la API", () => {
  it("normaliza todas las órdenes sin descartar ninguna", () => {
    const { ordenes, descartados } = normalizarOrdenes(REAL.data)
    expect(ordenes).toHaveLength(REAL.data.length)
    expect(descartados).toBe(0)
  })

  it("los servicios vienen anidados dentro de cada orden", () => {
    const { ordenes } = normalizarOrdenes(REAL.data)
    expect(ordenes.some((o) => o.servicios.length > 0)).toBe(true)
  })

  it("todos los estatus caen en los tres valores conocidos", () => {
    const { ordenes } = normalizarOrdenes(REAL.data)
    const validos = Object.values(ESTATUS_ORDEN)
    for (const orden of ordenes) {
      expect(validos).toContain(orden.estatus)
      for (const servicio of orden.servicios) expect(validos).toContain(servicio.estatus)
    }
  })

  it("ninguna orden real produce NaN en su resumen", () => {
    const { ordenes } = normalizarOrdenes(REAL.data)
    for (const orden of ordenes) {
      const r = resumenServicios(orden)
      expect(Number.isNaN(r.total)).toBe(false)
      expect(r.completados + r.pendientes).toBe(r.total)
    }
  })
})

describe("la unidad de una orden", () => {
  const DE_CAJA = { ...ORDEN_API, truck_id: null, nombre_camion: null, nombre_caja: "104" }

  it("una orden de caja pasa el esquema y conserva su caja", () => {
    const o = esquemaOrden.parse(DE_CAJA)
    expect(o.nombre_camion).toBe("")
    expect(o.nombre_caja).toBe("104")
  })

  it("una orden de camión queda sin caja", () => {
    expect(esquemaOrden.parse(ORDEN_API).nombre_caja).toBe("")
  })

  it("el filtro compara contra el número de la unidad que tenga", () => {
    expect(nombreUnidad(esquemaOrden.parse(ORDEN_API))).toBe("11")
    expect(nombreUnidad(esquemaOrden.parse(DE_CAJA))).toBe("104")
  })

  it("la caja se muestra con su prefijo y el camión tal cual", () => {
    expect(etiquetaUnidad(esquemaOrden.parse(ORDEN_API))).toBe("11")
    expect(etiquetaUnidad(esquemaOrden.parse(DE_CAJA))).toBe("Caja 104")
  })

  it("sin unidad no inventa una", () => {
    expect(nombreUnidad({})).toBe("")
    expect(etiquetaUnidad(undefined)).toBe("")
  })
})

describe("esquemaOrdenCompleta", () => {
  const RESPUESTA = {
    status: "success",
    orden: {
      id_orden: 360,
      fecha_orden: "2026-10-13 00:00:00",
      estatus: "Abierta",
      truck_id: null,
      caja_id: "7",
      tipo_cambio: null,
      nombre_camion: null,
      nombre_caja: "107",
    },
    servicios: [
      {
        id_servicio: "901",
        tipo_mantenimiento: "Correctivo",
        origen_servicio: "Interno",
        tipo_reparacion: "Cambiar luz trasera",
        estatus: "Pendiente",
        punto_origen: "inspeccion",
        punto_categoria: "Remolque",
        trip_number: 4512,
        detalles: [
          { id_detalle: "1", id_articulo: null, tipo_detalle: "Mano de Obra", descripcion: "Mano de Obra", cantidad: "1", costo: "250.00", categoria: null, id_gasto: null },
          { id_detalle: "2", id_articulo: null, tipo_detalle: "Refaccion", descripcion: "Foco", cantidad: "2", costo: "40.5", categoria: "Eléctrico", id_gasto: "88" },
        ],
      },
    ],
  }

  it("valida la orden de caja con los números como texto que manda PHP", () => {
    const { orden, servicios } = esquemaOrdenCompleta.parse(RESPUESTA)
    expect(orden.id_orden).toBe("360")
    expect(orden.fecha_orden).toBe("2026-10-13")
    expect(orden.truck_id).toBeNull()
    expect(orden.caja_id).toBe("7")
    expect(servicios[0].trip_number).toBe("4512")
    expect(servicios[0].detalles[1]).toMatchObject({ cantidad: 2, costo: 40.5, id_gasto: "88" })
  })

  it("un servicio sin reparación de origen no trae etiqueta", () => {
    const servicio = esquemaOrdenCompleta.parse({
      ...RESPUESTA,
      servicios: [{ ...RESPUESTA.servicios[0], punto_origen: null, punto_categoria: null, trip_number: null }],
    }).servicios[0]
    expect(origenDeServicio(servicio)).toBeNull()
  })
})

describe("origenDeServicio", () => {
  it("nombra la inspección con su rubro y su viaje", () => {
    expect(origenDeServicio({ punto_origen: "inspeccion", punto_categoria: "Motor", trip_number: "4512" }))
      .toBe("Inspección · Motor · viaje 4512")
  })

  it("la pendiente levantada a mano no tiene viaje", () => {
    expect(origenDeServicio({ punto_origen: "manual" })).toBe("Pendiente registrado manualmente")
  })
})

describe("totalDeConceptos", () => {
  it("usa el subtotal si lo trae y si no cantidad por costo", () => {
    expect(totalDeConceptos([
      { cantidad: 2, costo: 10 },
      { cantidad: 3, costo: 5, subtotal: 12 },
    ])).toBe(32)
  })

  it("sin conceptos el total es cero", () => {
    expect(totalDeConceptos()).toBe(0)
  })
})

describe("separarManoDeObra", () => {
  it("suma la mano de obra y deja el resto como conceptos", () => {
    const { manoDeObra, conceptos } = separarManoDeObra([
      { tipo_detalle: DETALLE_MANO_DE_OBRA, costo: 200 },
      { tipo_detalle: DETALLE_MANO_DE_OBRA, costo: 50 },
      { tipo_detalle: "Refaccion", costo: 40 },
    ])
    expect(manoDeObra).toBe(250)
    expect(conceptos).toHaveLength(1)
  })

  it("sin detalles no hay mano de obra", () => {
    expect(separarManoDeObra()).toEqual({ manoDeObra: 0, conceptos: [] })
  })
})

import { recortarPorReparacion } from "../model/orden"

describe("recortarPorReparacion", () => {
  const orden = {
    id_orden: "389",
    servicios: [
      { id_servicio: "1", tipo_reparacion: "Cambiar 2 llantas" },
      { id_servicio: "2", tipo_reparacion: "Cambiar filtro diesel" },
      { id_servicio: "3", tipo_reparacion: "Revisar LLANTAS traseras" },
      { id_servicio: "4", tipo_reparacion: "Patín izquierdo más bajo" },
    ],
  }

  it("deja solo los servicios que mencionan la palabra y recuerda cuántos tenía", () => {
    const recortada = recortarPorReparacion(orden, "llanta")
    expect(recortada.servicios.map((s) => s.id_servicio)).toEqual(["1", "3"])
    expect(recortada.servicios_totales).toBe(4)
  })

  it("ignora acentos y mayúsculas", () => {
    expect(recortarPorReparacion(orden, "patin").servicios).toHaveLength(1)
  })

  it("devuelve null si ningún servicio coincide y la misma orden sin búsqueda", () => {
    expect(recortarPorReparacion(orden, "frenos")).toBeNull()
    expect(recortarPorReparacion(orden, "  ")).toBe(orden)
  })
})
