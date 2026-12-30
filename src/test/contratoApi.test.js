import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { crearViaje } from "../entities/trip"
import { crearOrden, crearPendiente } from "../entities/maintenance-point"
import { guardarProgramacion } from "../entities/schedule"
import { guardarEmpleado } from "../entities/personal"
import { TIPO_UNIDAD, guardarUnidad } from "../entities/unit"
import { guardarCotizacion } from "../entities/quote"
import { actualizarGasto, capturarGasto } from "../entities/expense"
import { avisarAConductor, marcarTicketPagado, autorizarTicketPago, guardarTarifasConductor, registrarCobrosEtapas } from "../entities/finance"
import * as inspeccion from "../entities/inspection"
import * as reparacion from "../entities/roadside-repair"
import { crearOrdenServicio } from "../entities/service-order"
import { registrarAfinacion } from "../entities/tuning"
import { guardarEstadosDeViaje, obtenerTotalesPorEstado } from "../entities/ifta"
import { subirDocumentoSafety } from "../entities/safety"

/**
 * Lo que recibe el servidor al guardar desde cada pantalla.
 *
 * Los campos se copiaron de lo que mandaban las pantallas cuando llamaban a la
 * API por su cuenta: el PHP no cambió, así que tienen que seguir idénticos.
 */
const responder = (cuerpo) =>
  vi.fn(async () => ({ ok: true, status: 200, text: async () => JSON.stringify(cuerpo) }))

const enviado = () => {
  const [url, { body }] = globalThis.fetch.mock.calls.at(-1)
  return { url, campos: Object.fromEntries(body.entries()) }
}

const pdf = (nombre) => new File(["x"], nombre, { type: "application/pdf" })
const original = globalThis.fetch

beforeEach(() => {
  globalThis.fetch = responder({ status: "success", data: [] })
})
afterEach(() => {
  globalThis.fetch = original
})

const etapa = (extra = {}) => ({
  stageType: "borderCrossing",
  stage_number: 1,
  company_id: "4",
  loading_date: new Date(2026, 11, 20),
  delivery_date: null,
  date_of_departure: null,
  time_of_delivery: "",
  documentos: { bl: null },
  stops_in_transit: [],
  ...extra,
})

const viaje = (extra = {}) => ({
  datos: { trip_number: "1050", driver_id: "7", driver_id_second: "", truck_id: "", caja_id: "3", caja_externa_id: "9" },
  cajaExterna: false,
  pais: "USA",
  anio: 2026,
  transnacional: false,
  continuacion: false,
  etapas: [etapa()],
  ...extra,
})

describe("alta de viaje", () => {
  it("manda el texto null en lo que no se eligió", async () => {
    await crearViaje(viaje())
    const { url, campos } = enviado()
    expect(url).toContain("new_tripsv2.php")
    expect(campos).toMatchObject({
      op: "Alta", team_id: "", trip_number: "1050", driver_id: "7", driver_id_second: "null", truck_id: "null",
      caja_id: "3", caja_externa_id: "null", country_code: "USA", trip_year: "26", is_transnational: "0",
      transnational_number: "", movement_number: "", origen_id: "",
    })
  })

  it("manda la clave del formulario, y sin ella el campo no va", async () => {
    await crearViaje(viaje({ claveEnvio: "clave-123" }))
    expect(enviado().campos.clave_envio).toBe("clave-123")
    await crearViaje(viaje())
    expect(enviado().campos).not.toHaveProperty("clave_envio")
  })

  it("solo manda la caja del tipo elegido", async () => {
    await crearViaje(viaje({ cajaExterna: true }))
    expect(enviado().campos).toMatchObject({ caja_id: "null", caja_externa_id: "9" })
  })

  it("numera el movimiento según si empieza o continúa un cruce", async () => {
    await crearViaje(viaje({ transnacional: true, cruce: "3010", movimiento: 2 }))
    expect(enviado().campos).toMatchObject({ is_transnational: "1", transnational_number: "", movement_number: "1" })
    await crearViaje(viaje({ transnacional: true, continuacion: true, cruce: "3010", movimiento: 2 }))
    expect(enviado().campos).toMatchObject({ transnational_number: "3010", movement_number: "2" })
  })

  it("manda las etapas como texto y cada archivo en su campo", async () => {
    await crearViaje(viaje({
      etapas: [
        etapa({
          documentos: { bl: { file: pdf("a.pdf"), fileName: "bl final.pdf", vencimiento: "2027-01-01" }, ci: null },
          stops_in_transit: [{ location: "Dallas", bl_firmado_doc: { file: pdf("b.pdf"), fileName: "b.pdf" } }],
        }),
      ],
    }))
    const { campos } = enviado()
    const [guardada] = JSON.parse(campos.etapas)
    expect(guardada).toMatchObject({
      loading_date: "2026-12-20", delivery_date: null, estatus: "Up Coming",
      documentos: { bl: { fileName: "bl final.pdf", vencimiento: "2027-01-01" }, ci: null },
      stops_in_transit: [{ location: "Dallas", bl_firmado_doc: { fileName: "b.pdf" } }],
    })
    expect(campos.etapa_0_bl_file.name).toBe("bl final.pdf")
    expect(campos.etapa_0_stop_0_bl_firmado_file.name).toBe("b.pdf")
  })

  it("no da por guardado un viaje sin confirmación del servidor", async () => {
    globalThis.fetch = responder({ message: "Número repetido" })
    await expect(crearViaje(viaje())).rejects.toThrow("Número repetido")
  })
})

describe("gastos", () => {
  it("el alta manda generales, renglones y archivos", async () => {
    await capturarGasto({
      generales: { pais: "MX" }, renglones: [{ precio: 5 }], facturas: [pdf("1.pdf"), pdf("2.pdf")], ticket: null,
    })
    const { campos } = enviado()
    expect(campos.op).toBe("Alta")
    expect(JSON.parse(campos.generalData)).toEqual({ pais: "MX" })
    expect(JSON.parse(campos.detailsData)).toEqual([{ precio: 5 }])
    expect(Object.keys(campos).filter((c) => c.startsWith("factura_pdf_file"))).toHaveLength(2)
    expect(campos).not.toHaveProperty("ticket_jpg_file")
  })

  it("manda la clave del formulario, y sin ella el campo no va", async () => {
    const gasto = { generales: {}, renglones: [], facturas: [], ticket: null }
    await capturarGasto({ ...gasto, claveEnvio: "clave-123" })
    expect(enviado().campos.clave_envio).toBe("clave-123")

    globalThis.fetch = responder({ status: "success" })
    await capturarGasto(gasto)
    expect(enviado().campos).not.toHaveProperty("clave_envio")
  })

  it("editar exige confirmación", async () => {
    globalThis.fetch = responder({ message: "Sin permiso" })
    await expect(actualizarGasto({ id_gasto: 1 })).rejects.toThrow("Sin permiso")
  })
})

describe("finanzas", () => {
  it("los cobros y las tarifas viajan en items", async () => {
    await registrarCobrosEtapas([{ id: "1", tarifa: "20.00" }])
    expect(enviado().campos).toEqual({ op: "I_pago_stage_bulk", items: '[{"id":"1","tarifa":"20.00"}]' })
    await guardarTarifasConductor([{ driver_id: 1, valor_milla: 0.5 }])
    expect(enviado().campos).toEqual({ op: "I_update_millasDriverBulk", items: '[{"driver_id":1,"valor_milla":0.5}]' })
  })

  it("autoriza el ticket con todos sus campos", async () => {
    await autorizarTicketPago({ trip_id: "5", amount: 100, ajustes: { 1: 3 }, comentarios: "" })
    expect(enviado().campos).toEqual({
      op: "send_ticket_pago", trip_id: "5", amount: "100", ajustes: '{"1":3}', comentarios: "",
    })
  })

  it("marca como pagado solo al operador elegido", async () => {
    await marcarTicketPagado({ tripId: 5, conductorId: 8 })
    expect(enviado().campos).toEqual({ op: "update_ticket_pago", trip_id: "5", driver_id: "8" })
  })

  it("el aviso al conductor lleva título y mensaje", async () => {
    await avisarAConductor({ conductorId: 8, titulo: "Pago", mensaje: "Listo" })
    expect(enviado().campos).toEqual({ op: "send_push", driver_id: "8", title: "Pago", body: "Listo" })
  })
})

describe("mantenimiento y Safety", () => {
  it("quitar un documento manda el registro al que pertenece", async () => {
    await inspeccion.eliminarDocumento({ documentoId: 3, registroId: 40 })
    expect(enviado().campos).toEqual({ op: "delete_doc", id_doc: "3", id_inspeccion: "40" })
    await reparacion.eliminarDocumento({ documentoId: 3, registroId: 41 })
    expect(enviado().campos).toEqual({ op: "delete_doc", id_doc: "3", id_reparacion: "41" })
  })

  it("la inspección manda en blanco lo vacío y omite lo que es solo de pantalla", async () => {
    await inspeccion.guardarInspeccion({
      inspeccion: { truck_id: null, multa: 5, trip_number_search: "x", documentos: [1] },
      reportes: [{ codigo: "A" }],
      archivos: [pdf("f.pdf")],
    })
    const { campos } = enviado()
    expect(campos).toMatchObject({ op: "save", truck_id: "", multa: "5", reportes: '[{"codigo":"A"}]' })
    expect(campos).not.toHaveProperty("trip_number_search")
    expect(campos).not.toHaveProperty("documentos")
    expect(campos["invoices[0]"].name).toBe("f.pdf")
  })

  it("la afinación, el documento y las millas por estado conservan sus nombres", async () => {
    await registrarAfinacion({ truckId: 1, millasAcumuladas: 900, porcentajeAceite: 40 })
    expect(enviado().campos).toEqual({
      op: "reset_counter", truck_id: "1", millas_acumuladas: "900", porcentaje_aceite: "40",
    })
    await subirDocumentoSafety({ tripId: 2, tipo: "reporte_pcmiller", archivo: pdf("p.pdf") })
    expect(enviado().campos).toMatchObject({ op: "upload_doc", trip_id: "2", doc_type: "reporte_pcmiller" })
    await guardarEstadosDeViaje({ tripId: 2, estados: [{ state: "TX" }] })
    expect(enviado().campos).toEqual({ op: "insert_ifta", trip_id: "2", states: '[{"state":"TX"}]' })
  })

  it("crear una orden devuelve su folio", async () => {
    globalThis.fetch = responder({ status: "success", id_orden: 77 })
    const creada = await crearOrdenServicio({ camionId: 1, fecha: new Date(2026, 11, 1), tipoCambio: 18, servicios: [] })
    expect(creada.id_orden).toBe(77)
    expect(enviado().campos.op).toBe("AltaOrden")
  })

  it("los totales de IFTA solo llevan los filtros elegidos", async () => {
    await obtenerTotalesPorEstado({ year: 2026 })
    expect(enviado().campos).toEqual({ op: "get_ifta_totals_by_state", year: "2026" })
  })
})

describe("altas con clave de envío", () => {
  const altas = {
    "orden de mantenimiento": (claveEnvio) => crearOrden({ unidadTipo: "camion", unidadId: 3, servicios: [], claveEnvio }),
    "reparación pendiente": (claveEnvio) => crearPendiente({ unidadTipo: "camion", unidadId: 3, descripcion: "Freno", claveEnvio }),
    "orden de servicio": (claveEnvio) => crearOrdenServicio({ camionId: 1, fecha: "2026-12-26", servicios: [], claveEnvio }),
    "reparación en ruta": (claveEnvio) => reparacion.guardarReparacion({ reparacion: { truck_id: 1 }, archivos: [], claveEnvio }),
    inspección: (claveEnvio) => inspeccion.guardarInspeccion({ inspeccion: { truck_id: 1 }, reportes: [], archivos: [], claveEnvio }),
    afinación: (claveEnvio) => registrarAfinacion({ truckId: 1, porcentajeAceite: 40, claveEnvio }),
    empleado: (claveEnvio) => guardarEmpleado({ nombre: "Ana", claveEnvio }),
    cotización: (claveEnvio) => guardarCotizacion({ nombre: "Laredo", claveEnvio }),
    camión: (claveEnvio) => guardarUnidad({ tipo: TIPO_UNIDAD.CAMION, unidad: { unidad: "1" }, requisitos: [], claveEnvio }),
    caja: (claveEnvio) => guardarUnidad({ tipo: TIPO_UNIDAD.CAJA, unidad: { no_caja: "1" }, requisitos: [], claveEnvio }),
    conductor: (claveEnvio) => guardarUnidad({ tipo: TIPO_UNIDAD.CONDUCTOR, unidad: { nombre: "Ana" }, requisitos: [], claveEnvio }),
    programación: (claveEnvio) => guardarProgramacion({ formulario: { destino: "Laredo", salida: "2026-12-27T10:00" }, claveEnvio }),
  }

  it.each(Object.entries(altas))("%s: la manda si la tiene, y si no el campo no va", async (_nombre, alta) => {
    await alta("clave-123")
    expect(enviado().campos.clave_envio).toBe("clave-123")
    await alta()
    expect(enviado().campos).not.toHaveProperty("clave_envio")
  })

  it("editar un camión no lleva clave", async () => {
    await guardarUnidad({ tipo: TIPO_UNIDAD.CAMION, unidad: { truck_id: "4", unidad: "1" }, requisitos: [], claveEnvio: "clave-123" })
    expect(enviado().campos).toMatchObject({ op: "saveTruck", truck_id: "4" })
    expect(enviado().campos).not.toHaveProperty("clave_envio")
  })

  it("editar un empleado no lleva clave", async () => {
    await guardarEmpleado({ id: "4", nombre: "Ana", claveEnvio: "clave-123" })
    expect(enviado().campos).toEqual({ op: "update", id: "4", nombre: "Ana" })
  })

  it("editar una programación no lleva clave", async () => {
    await guardarProgramacion({ formulario: { destino: "Laredo" }, id: "4", claveEnvio: "clave-123" })
    expect(enviado().campos).toMatchObject({ op: "update", id: "4" })
    expect(enviado().campos).not.toHaveProperty("clave_envio")
  })
})
