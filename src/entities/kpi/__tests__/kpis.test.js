import { describe, it, expect } from "vitest"
import {
  ESTADO_MES_KPI as ESTADO_MES, SENTIDO_KPI as SENTIDO, cumpleMeta, estadoMes, filtrarPersonasKpi, mesCorto, mesLargo,
  mesesConEstado, resumenKpi, textoMeta, validarMeta, formatoValorKpi, usaBaseFecha, agruparPorModulo,
  textoSinFecha, metaComoTexto, conMetaDeBorrador, basesFechaDe, nombreBaseFecha, conUltimosMeses, MESES_EN_INICIO,
} from "../model/kpis"

describe("cumpleMeta", () => {
  it("con meta mínima se cumple al llegar o pasar", () => {
    expect(cumpleMeta(40, 40, SENTIDO.MINIMO)).toBe(true)
    expect(cumpleMeta(39, 40, SENTIDO.MINIMO)).toBe(false)
  })
  it("con tope se cumple al quedar en la meta o debajo", () => {
    expect(cumpleMeta(5000, 5000, SENTIDO.TOPE)).toBe(true)
    expect(cumpleMeta(5001, 5000, SENTIDO.TOPE)).toBe(false)
  })
  it("sin meta no se evalúa", () => {
    expect(cumpleMeta(10, null, SENTIDO.MINIMO)).toBeNull()
    expect(cumpleMeta(10, "", SENTIDO.TOPE)).toBeNull()
  })
})

describe("estadoMes", () => {
  it("un mes cerrado es verde o rojo", () => {
    expect(estadoMes(45, 40, SENTIDO.MINIMO)).toBe(ESTADO_MES.CUMPLE)
    expect(estadoMes(30, 40, SENTIDO.MINIMO)).toBe(ESTADO_MES.FALLA)
  })
  it("el mes en curso no se pinta de rojo mientras aún puede llegar a la meta", () => {
    expect(estadoMes(10, 40, SENTIDO.MINIMO, true)).toBe(ESTADO_MES.EN_CURSO)
    expect(estadoMes(41, 40, SENTIDO.MINIMO, true)).toBe(ESTADO_MES.CUMPLE)
  })
  it("el mes en curso con tope se pinta de rojo en cuanto lo pasa", () => {
    expect(estadoMes(100, 5000, SENTIDO.TOPE, true)).toBe(ESTADO_MES.EN_CURSO)
    expect(estadoMes(6000, 5000, SENTIDO.TOPE, true)).toBe(ESTADO_MES.FALLA)
  })
  it("sin meta queda neutro", () => {
    expect(estadoMes(10, null, SENTIDO.MINIMO, true)).toBe(ESTADO_MES.SIN_META)
  })
})

describe("meses", () => {
  it("nombra los meses en español", () => {
    expect(mesCorto("2026-01")).toBe("ene 26")
    expect(mesLargo("2026-12")).toBe("diciembre 2026")
  })
})

describe("resumenKpi", () => {
  const kpi = {
    meta: 40,
    sentido: SENTIDO.MINIMO,
    unidad: "viajes",
    serie: [
      { mes: "2026-09", valor: 45 },
      { mes: "2026-10", valor: 38 },
      { mes: "2026-11", valor: 41 },
      { mes: "2026-12", valor: 12 },
    ],
  }
  it("el último mes es el actual y queda en curso", () => {
    const meses = mesesConEstado(kpi)
    expect(meses[3]).toMatchObject({ enCurso: true, estado: ESTADO_MES.EN_CURSO })
    expect(meses[1].estado).toBe(ESTADO_MES.FALLA)
  })
  it("cuenta los meses cerrados que cumplieron", () => {
    const r = resumenKpi(kpi)
    expect(r.actual.mes).toBe("2026-12")
    expect(r.anterior.mes).toBe("2026-11")
    expect(r.cumplidos).toBe(2)
    expect(r.evaluados).toBe(3)
  })
  it("sin serie no truena", () => {
    expect(resumenKpi({}).actual).toBeNull()
  })
})

describe("textoMeta y validarMeta", () => {
  it("describe la meta según su sentido", () => {
    expect(textoMeta({ meta: 40, sentido: SENTIDO.MINIMO, unidad: "viajes" })).toBe("Meta 40 viajes")
    expect(textoMeta({ meta: 5000, sentido: SENTIDO.TOPE, unidad: "millas" })).toBe("Máximo 5,000 millas")
    expect(textoMeta({ meta: null })).toBe("Sin meta")
  })
  it("acepta vacío como quitar la meta y rechaza negativos o texto", () => {
    expect(validarMeta("")).toEqual({ ok: true, meta: null })
    expect(validarMeta(" 42.456 ")).toEqual({ ok: true, meta: 42.46 })
    expect(validarMeta("-1").ok).toBe(false)
    expect(validarMeta("abc").ok).toBe(false)
  })
})

describe("filtrarPersonasKpi", () => {
  const personas = [{ name: "Angélica", user: "angie", type: "Administrativo" }, { name: "Richard", user: "rich", type: "Admin" }]
  it("busca sin acentos ni mayúsculas en nombre, usuario y tipo", () => {
    expect(filtrarPersonasKpi(personas, "angelica")).toHaveLength(1)
    expect(filtrarPersonasKpi(personas, "RICH")).toHaveLength(1)
    expect(filtrarPersonasKpi(personas, "admin")).toHaveLength(2)
    expect(filtrarPersonasKpi(personas, "  ")).toHaveLength(2)
  })
})

describe("KPIs que vendrán", () => {
  it("respeta los decimales de cada KPI", () => {
    expect(formatoValorKpi(1.5, 2)).toBe("1.50")
    expect(formatoValorKpi(1234.4)).toBe("1,234")
    expect(textoMeta({ meta: 1.25, sentido: SENTIDO.TOPE, unidad: "$/milla", decimales: 2 })).toBe("Máximo 1.25 $/milla")
  })
  it("solo ofrece la fecha base si el KPI se calcula sobre viajes", () => {
    expect(usaBaseFecha({ base_fecha: "regreso" })).toBe(true)
    expect(usaBaseFecha({ base_fecha: null })).toBe(false)
  })
  it("agrupa por módulo en el orden en que llegan", () => {
    const grupos = agruparPorModulo([
      { clave: "a", modulo: "Viajes" }, { clave: "b", modulo: "Diesel" }, { clave: "c", modulo: "Viajes" }, { clave: "d" },
    ])
    expect(grupos.map((g) => [g.modulo, g.kpis.map((k) => k.clave)])).toEqual([
      ["Viajes", ["a", "c"]], ["Diesel", ["b"]], ["General", ["d"]],
    ])
  })
})

describe("textoSinFecha", () => {
  it("dice cuántos viajes y qué fecha les falta", () => {
    expect(textoSinFecha({ sin_fecha: 8, base_fecha: "regreso" }).corto).toBe("8 viajes sin fecha de regreso")
    expect(textoSinFecha({ sin_fecha: 1, base_fecha: "salida" }).corto).toBe("1 viaje sin fecha de salida")
    expect(textoSinFecha({ sin_fecha: 1, base_fecha: "salida" }).detalle).toMatch(/^Un viaje completado .* no tiene fecha de salida/)
  })
})

describe("KPIs por etapa", () => {
  const tarifas = { clave: "ingresos_tarifa", cuenta: "etapas", base_fecha: "regreso", sin_fecha: 2 }

  it("nombra las fechas de la etapa", () => {
    expect(basesFechaDe(tarifas).map((b) => b.nombre)).toEqual(["Fecha de entrega", "Fecha de carga"])
    expect(basesFechaDe({ base_fecha: "regreso" }).map((b) => b.nombre)).toEqual(["Fecha de regreso", "Fecha de salida"])
    expect(nombreBaseFecha("salida", tarifas)).toBe("carga")
    expect(nombreBaseFecha("salida")).toBe("salida")
  })

  it("cuenta etapas sin fecha en lugar de viajes", () => {
    expect(textoSinFecha(tarifas).corto).toBe("2 etapas sin fecha")
    expect(textoSinFecha({ ...tarifas, sin_fecha: 1 }).detalle).toMatch(/^Una etapa con carga .* no tiene fecha de carga ni de entrega/)
  })
})


describe("conMetaDeBorrador y metaComoTexto", () => {
  const kpi = { clave: "x", meta: 40 }
  it("usa lo escrito para la vista previa", () => {
    expect(conMetaDeBorrador(kpi, "50").meta).toBe(50)
    expect(conMetaDeBorrador(kpi, "").meta).toBeNull()
  })
  it("si lo escrito no es válido deja la meta guardada", () => {
    expect(conMetaDeBorrador(kpi, "-3").meta).toBe(40)
  })
  it("convierte la meta en texto para el campo", () => {
    expect(metaComoTexto(kpi)).toBe("40")
    expect(metaComoTexto({ meta: null })).toBe("")
  })
})

describe("conUltimosMeses", () => {
  const serie = Array.from({ length: 12 }, (_, i) => ({ mes: `2026-${String(i + 1).padStart(2, "0")}`, valor: i }))
  const kpi = { clave: "k", meta: 5, sentido: "minimo", serie }

  it("en Inicio deja solo los últimos 5 meses, el actual incluido", () => {
    const corto = conUltimosMeses(kpi, MESES_EN_INICIO)
    expect(corto.serie.map((m) => m.mes)).toEqual(["2026-08", "2026-09", "2026-10", "2026-11", "2026-12"])
    expect(resumenKpi(corto).evaluados).toBe(4)
  })

  it("sin número de meses deja los 12, como en el Gestor", () => {
    expect(conUltimosMeses(kpi, undefined)).toBe(kpi)
  })

  it("no inventa meses si la serie es más corta", () => {
    const corto = { ...kpi, serie: serie.slice(0, 3) }
    expect(conUltimosMeses(corto, 5)).toBe(corto)
  })
})

describe("KPI de diesel por galón", () => {
  it("avisa las cargas sin Fleet One en lugar de fechas", () => {
    const diesel = { clave: "diesel_galon", cuenta: "cargas", base_fecha: null, sin_fecha: 3 }
    expect(textoSinFecha(diesel).corto).toBe("3 cargas sin Fleet One")
    expect(textoSinFecha({ ...diesel, sin_fecha: 1 }).detalle).toMatch(/^Una carga de diesel .* no tiene capturado lo que cobró Fleet One/)
  })

  it("no usa fecha base, así que el Gestor no muestra el selector", () => {
    expect(usaBaseFecha({ clave: "diesel_galon", base_fecha: null })).toBe(false)
  })
})
