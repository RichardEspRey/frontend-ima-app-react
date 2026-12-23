/**
 * Zona horaria con la que se decide la hora de los avisos diarios.
 *
 * Es la de la oficina. Va fija para que el corte de las 10:00 no dependa del
 * reloj de MySQL —que corre en otra zona— ni del de la máquina de cada quien.
 *
 * @type {string}
 */
export const ZONA_AVISOS = "America/Monterrey"

/**
 * A qué hora, en {@link ZONA_AVISOS}, sale el aviso diario de diesel.
 *
 * @type {number}
 */
export const HORA_CORTE_DIESEL = 10

/**
 * Cuántos días se conserva un aviso en la campana.
 *
 * @type {number}
 */
export const DIAS_DE_AVISO_DERIVADO = 14

/**
 * Los tipos de aviso que se calculan en el front, sin tabla en el servidor.
 *
 * @readonly
 * @enum {string}
 */
export const TIPO_AVISO = {
  DIESEL: "diesel",
  MANTENIMIENTO: "mantenimiento",
  PROGRAMACION: "programacion",
  DESPACHO: "despacho",
  DOCUMENTOS: "documentos",
  SAFETY: "safety",
  DOC_POR_VENCER: "doc_por_vencer",
  DOC_VENCIDO: "doc_vencido",
  DOC_SEMANAL: "doc_semanal",
  COMENTARIO: "comentario",
  SIN_DIESEL: "sin_diesel",
  SOLICITUD_ELIMINACION: "solicitud_eliminacion",
  SOLICITUD_RESUELTA: "solicitud_resuelta",
}

/**
 * Los avisos calculados en el front, uno por cada lista de Notificaciones manager.
 *
 * Son las categorías de `Notifications.php` y de la tabla `notif_suscriptores`.
 *
 * @readonly
 * @enum {string}
 */
export const CATEGORIA_AVISO = {
  DIESEL_STATE: "diesel_state",
  DIESEL_FLEETONE: "diesel_fleetone",
  SIN_FALLAS: "sin_fallas",
  SIN_INSPECCION: "sin_inspeccion",
  VIAJE_PROGRAMADO: "viaje_programado",
  VIAJE_DESPACHO: "viaje_despacho",
  VIAJE_DOCUMENTOS: "viaje_documentos",
  SAFETY_LIBRO: "safety_libro",
  SAFETY_DIESEL: "safety_diesel",
  SAFETY_PCMILLER: "safety_pcmiller",
  DOC_POR_VENCER: "doc_por_vencer",
  DOC_VENCIDO: "doc_vencido",
  DOC_SEMANAL: "doc_semanal",
  VIAJE_COMENTARIO: "viaje_comentario",
  VIAJE_SIN_DIESEL: "viaje_sin_diesel",
  GASTO_ELIMINACION: "gasto_eliminacion",
  GASTO_ELIMINACION_RESUELTA: "gasto_eliminacion_resuelta",
}

/**
 * A qué avisos tiene derecho una persona cuando el servidor no da sus listas.
 *
 * Es el reparto de antes de que existiera `Notifications.php`: por permiso de pantalla
 * y por la suscripción a Inspecciones. Sirve de respaldo si ese archivo no está
 * o falla, para que nadie se quede sin avisos.
 *
 * @param {object} acceso Lo que la persona puede ver.
 * @param {boolean} acceso.veDiesel Si entra a Gastos diesel.
 * @param {boolean} acceso.recibeInspecciones Si está en la lista de Inspecciones.
 * @param {boolean} acceso.veProgramacion Si ve la pestaña Programación.
 * @param {boolean} acceso.veDespacho Si ve la pestaña Despacho.
 * @param {boolean} acceso.veSafety Si entra a Safety General.
 * @param {boolean} [acceso.veDocumentos] Si entra a algún módulo de IMA Manager.
 * @param {boolean} [acceso.veViajes] Si entra al Administrador de viajes.
 * @param {boolean} [acceso.revisaGastos] Si puede eliminar gastos y revisar solicitudes.
 * @param {boolean} [acceso.veGastos] Si entra al Administrador gastos.
 * @returns {Set.<string>} Las categorías que le tocan.
 */
export function categoriasPorDefecto({
  veDiesel,
  recibeInspecciones,
  veProgramacion,
  veDespacho,
  veSafety,
  veDocumentos,
  veViajes,
  revisaGastos,
  veGastos,
}) {
  return new Set([
    ...(veDocumentos
      ? [CATEGORIA_AVISO.DOC_POR_VENCER, CATEGORIA_AVISO.DOC_VENCIDO, CATEGORIA_AVISO.DOC_SEMANAL]
      : []),
    ...(veDiesel ? [CATEGORIA_AVISO.DIESEL_STATE, CATEGORIA_AVISO.DIESEL_FLEETONE, CATEGORIA_AVISO.VIAJE_SIN_DIESEL] : []),
    ...(recibeInspecciones ? [CATEGORIA_AVISO.SIN_FALLAS, CATEGORIA_AVISO.SIN_INSPECCION] : []),
    ...(veProgramacion ? [CATEGORIA_AVISO.VIAJE_PROGRAMADO] : []),
    ...(veDespacho ? [CATEGORIA_AVISO.VIAJE_DESPACHO, CATEGORIA_AVISO.VIAJE_DOCUMENTOS] : []),
    ...(veViajes ? [CATEGORIA_AVISO.VIAJE_COMENTARIO] : []),
    ...(revisaGastos ? [CATEGORIA_AVISO.GASTO_ELIMINACION] : []),
    ...(veGastos ? [CATEGORIA_AVISO.GASTO_ELIMINACION_RESUELTA] : []),
    ...(veSafety
      ? [CATEGORIA_AVISO.SAFETY_LIBRO, CATEGORIA_AVISO.SAFETY_DIESEL, CATEGORIA_AVISO.SAFETY_PCMILLER]
      : []),
  ])
}

const MILISEGUNDOS_POR_DIA = 86400000
const MAXIMO_EN_DETALLE = 3

const dosDigitos = (n) => String(n).padStart(2, "0")
const entero = (valor) => parseInt(valor || 0, 10) || 0
const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`
const juntar = (partes, separador = " · ") => partes.filter(Boolean).join(separador)

const resumirLista = (elementos) =>
  elementos.length <= MAXIMO_EN_DETALLE
    ? elementos.join(", ")
    : `${elementos.slice(0, MAXIMO_EN_DETALLE).join(", ")} y ${elementos.length - MAXIMO_EN_DETALLE} más`

/**
 * Escribe una fecha como las manda PHP, en la hora de la máquina.
 *
 * Los avisos calculados aquí se mezclan y se ordenan con los del servidor, así
 * que llevan el mismo formato de texto.
 *
 * @param {Date} fecha La fecha a escribir.
 * @returns {string} `AAAA-MM-DD HH:mm:ss`.
 *
 * @example
 * fechaLocal(new Date(2026, 10, 16, 10, 0, 0)) // "2026-11-16 10:00:00"
 */
export function fechaLocal(fecha) {
  return (
    `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())} ` +
    `${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}:${dosDigitos(fecha.getSeconds())}`
  )
}

/**
 * Qué marca el reloj de pared en una zona horaria.
 *
 * @param {Date} fecha El instante.
 * @param {string} [zona] La zona IANA.
 * @returns {{anio: number, mes: number, dia: number, hora: number, minuto: number, segundo: number}} El reloj de esa zona.
 */
export function relojEnZona(fecha, zona = ZONA_AVISOS) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zona,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(fecha)
      .map((parte) => [parte.type, parte.value]),
  )

  return {
    anio: Number(partes.year),
    mes: Number(partes.month),
    dia: Number(partes.day),
    hora: Number(partes.hour),
    minuto: Number(partes.minute),
    segundo: Number(partes.second),
  }
}

/**
 * El corte diario vigente: el de hoy si ya dieron las 10, o el de ayer.
 *
 * @param {Date} ahora El instante actual.
 * @param {object} [opciones] Ajustes del corte.
 * @param {string} [opciones.zona] Zona en la que se mide la hora.
 * @param {number} [opciones.hora] Hora del corte en esa zona.
 * @returns {{fecha: string, momento: Date}} El día del corte y el instante exacto en que ocurrió.
 *
 * @example
 * corteDiario(new Date("2026-11-16T15:59:59Z")).fecha // "2026-11-15": en Monterrey son las 9:59
 */
export function corteDiario(ahora, { zona = ZONA_AVISOS, hora = HORA_CORTE_DIESEL } = {}) {
  const reloj = relojEnZona(ahora, zona)
  const yaPaso = reloj.hora >= hora
  const dia = new Date(Date.UTC(reloj.anio, reloj.mes - 1, reloj.dia - (yaPaso ? 0 : 1)))
  const segundosDesdeElCorte =
    (reloj.hora - hora + (yaPaso ? 0 : 24)) * 3600 + reloj.minuto * 60 + reloj.segundo

  return {
    fecha: dia.toISOString().slice(0, 10),
    momento: new Date(ahora.getTime() - segundosDesdeElCorte * 1000),
  }
}

/**
 * Los avisos diarios de diesel: State pending y Fleet One pending acumulados.
 *
 * Sale uno por tipo y por día de corte; lo que está en ceros no avisa.
 *
 * @param {Array.<object>} viajes El resumen por viaje de `getAll_diesel`.
 * @param {{fecha: string, momento: Date}} corte El corte de {@link corteDiario}.
 * @returns {Array.<object>} Cero, uno o dos avisos.
 */
export function avisosDeDiesel(viajes, corte) {
  const creado = fechaLocal(corte.momento)
  const destino = { ruta: "/admin-diesel" }

  const resumen = (campo) => {
    const conPendientes = viajes.filter((viaje) => entero(viaje[campo]) > 0)
    return {
      viajes: conPendientes.length,
      total: conPendientes.reduce((suma, viaje) => suma + entero(viaje[campo]), 0),
    }
  }

  const state = resumen("state_pending_count")
  const fleet = resumen("fleetone_pending_count")
  const avisos = []

  if (state.total > 0) {
    avisos.push({
      id: `diesel-state-${corte.fecha}`,
      categoria: CATEGORIA_AVISO.DIESEL_STATE,
      tipo: TIPO_AVISO.DIESEL,
      titulo: "State pending",
      subtitulo: `${contar(state.total, "estado pendiente", "estados pendientes")} en ${contar(state.viajes, "viaje", "viajes")}`,
      created_at: creado,
      destino,
    })
  }

  if (fleet.total > 0) {
    avisos.push({
      id: `diesel-fleetone-${corte.fecha}`,
      categoria: CATEGORIA_AVISO.DIESEL_FLEETONE,
      tipo: TIPO_AVISO.DIESEL,
      titulo: "Fleet One pending",
      subtitulo: `${contar(fleet.total, "ticket pendiente", "tickets pendientes")} en ${contar(fleet.viajes, "viaje", "viajes")}`,
      created_at: creado,
      destino,
    })
  }

  return avisos
}

/**
 * Las columnas de Safety General que avisan, cada una con su lista de personas.
 *
 * @readonly
 * @type {Array.<{campo: string, categoria: string, nombre: string}>}
 */
export const DOCUMENTOS_DE_SAFETY = [
  { campo: "libro_electronico", categoria: CATEGORIA_AVISO.SAFETY_LIBRO, nombre: "Libro electrónico" },
  { campo: "reporte_diesel", categoria: CATEGORIA_AVISO.SAFETY_DIESEL, nombre: "Reporte Diesel" },
  { campo: "reporte_pcmiller", categoria: CATEGORIA_AVISO.SAFETY_PCMILLER, nombre: "Reporte PC Miller" },
]

/**
 * Los avisos diarios de Safety: uno por columna con viajes pendientes.
 *
 * Cuenta lo mismo que la pestaña Pendientes de Documentación: los viajes a los
 * que les falta ese documento. Una columna al corriente no avisa.
 *
 * @param {Array.<object>} viajes Los viajes de `get_safety_trips`.
 * @param {{fecha: string, momento: Date}} corte El corte de {@link corteDiario}.
 * @returns {Array.<object>} De cero a tres avisos.
 */
export function avisosDeSafety(viajes, corte) {
  const creado = fechaLocal(corte.momento)

  return DOCUMENTOS_DE_SAFETY.map((documento) => ({
    documento,
    faltan: viajes.filter((viaje) => !viaje[documento.campo]).length,
  }))
    .filter(({ faltan }) => faltan > 0)
    .map(({ documento, faltan }) => ({
      id: `${documento.categoria}-${corte.fecha}`,
      categoria: documento.categoria,
      tipo: TIPO_AVISO.SAFETY,
      titulo: `${documento.nombre} pendiente`,
      subtitulo: `${contar(faltan, "viaje", "viajes")} sin ${documento.nombre}`,
      created_at: creado,
      destino: { ruta: "/safety" },
    }))
}

/**
 * Cuántos días antes de vencer avisa un documento.
 *
 * Es el mismo umbral con el que las pantallas de IMA Manager pintan «Por vencer».
 *
 * @type {number}
 */
export const DIAS_POR_VENCER = 30

/**
 * Los cuatro módulos de IMA Manager que tienen documentos con vencimiento.
 *
 * @readonly
 * @type {Object.<string, {nombre: string, ruta: string}>}
 */
export const MODULOS_DE_DOCUMENTOS = {
  ima: { nombre: "IMA", ruta: "/ima-manager" },
  conductores: { nombre: "Conductores", ruta: "/admin-drivers" },
  camiones: { nombre: "Camiones", ruta: "/admin-trucks" },
  cajas: { nombre: "Cajas", ruta: "/admin-trailers" },
}

const encendido = (valor) => valor === true || String(valor) === "1"

const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}/

const diaUTC = (texto) => {
  const [anio, mes, dia] = texto.slice(0, 10).split("-").map(Number)
  return Date.UTC(anio, mes - 1, dia)
}

const diasEntre = (desde, hasta) => Math.round((diaUTC(hasta) - diaUTC(desde)) / MILISEGUNDOS_POR_DIA)

const fechaCorta = (texto) => {
  const [anio, mes, dia] = texto.slice(0, 10).split("-")
  return `${dia}/${mes}/${anio}`
}

/**
 * Los documentos con vencimiento de un módulo, uno por requisito y dueño.
 *
 * Solo cuentan los requisitos activos con vencimiento y los documentos que
 * tienen archivo y fecha: lo que no se ha subido no avisa.
 *
 * @param {string} modulo Una llave de {@link MODULOS_DE_DOCUMENTOS}.
 * @param {Array.<object>} requisitos Los requisitos del módulo.
 * @param {Array.<{id: (string|number), nombre: string, docs: object}>} duenos De quién es cada expediente.
 * @returns {Array.<{modulo: string, duenoId: string, dueno: string, clave: string, documento: string, vencimiento: string}>}
 *   Los documentos con su fecha de vencimiento.
 */
export function documentosDeModulo(modulo, requisitos, duenos) {
  const conVencimiento = (requisitos ?? []).filter((r) => encendido(r.tiene_vencimiento) && encendido(r.activo ?? 1))
  return (duenos ?? []).flatMap((dueno) =>
    conVencimiento.flatMap((requisito) => {
      const doc = dueno.docs?.[requisito.key_name]
      const vencimiento = String(doc?.fecha_vencimiento ?? "")
      if (!doc?.url_pdf || !FECHA_VALIDA.test(vencimiento) || vencimiento.startsWith("0000")) return []
      return [
        {
          modulo,
          duenoId: String(dueno.id),
          dueno: dueno.nombre,
          clave: requisito.key_name,
          documento: String(requisito.label || requisito.key_name).trim(),
          vencimiento: vencimiento.slice(0, 10),
        },
      ]
    }),
  )
}

/**
 * Junta los documentos con vencimiento de IMA, Conductores, Camiones y Cajas.
 *
 * De Conductores solo entran los activos; los dados de baja no avisan.
 *
 * @param {object} expedientes Lo que devuelve cada módulo; cualquiera puede faltar.
 * @param {{requisitos: Array, valores: object}} [expedientes.ima] `IMA_Docsv2.php` · getAll.
 * @param {{requisitos: Array, unidades: Array}} [expedientes.conductores] `drivers_v2.php` · getInitData.
 * @param {{requisitos: Array, unidades: Array}} [expedientes.camiones] `trucks_v2.php` · getInitData.
 * @param {{requisitos: Array, unidades: Array}} [expedientes.cajas] `cajas_v2.php` · getInitData.
 * @returns {Array.<object>} Los documentos de {@link documentosDeModulo} de los cuatro módulos.
 */
export function documentosConVencimiento({ ima, conductores, camiones, cajas }) {
  return [
    ...documentosDeModulo("ima", ima?.requisitos, ima ? [{ id: "ima", nombre: "IMA Express", docs: ima.valores }] : []),
    ...documentosDeModulo(
      "conductores",
      conductores?.requisitos,
      (conductores?.unidades ?? [])
        .filter((d) => (d.estado || "Activo") === "Activo")
        .map((d) => ({ id: d.driver_id, nombre: d.nombre, docs: d.docs })),
    ),
    ...documentosDeModulo(
      "camiones",
      camiones?.requisitos,
      (camiones?.unidades ?? []).map((t) => ({ id: t.truck_id, nombre: `Camión ${t.unidad}`, docs: t.docs })),
    ),
    ...documentosDeModulo(
      "cajas",
      cajas?.requisitos,
      (cajas?.unidades ?? []).map((c) => ({ id: c.caja_id, nombre: `Caja ${c.no_caja}`, docs: c.docs })),
    ),
  ]
}

/**
 * Si un documento está vencido, por vencer o vigente en un día dado.
 *
 * @param {string} vencimiento `AAAA-MM-DD`.
 * @param {string} hoy `AAAA-MM-DD`.
 * @returns {{estado: ("vencido"|"por_vencer"|"vigente"), dias: number}} El estado y los días que le faltan (negativos si ya venció).
 *
 * @example
 * estadoDeVencimiento("2026-12-24", "2026-11-24") // { estado: "por_vencer", dias: 30 }
 */
export function estadoDeVencimiento(vencimiento, hoy) {
  const dias = diasEntre(hoy, vencimiento)
  if (dias < 0) return { estado: "vencido", dias }
  if (dias <= DIAS_POR_VENCER) return { estado: "por_vencer", dias }
  return { estado: "vigente", dias }
}

/**
 * Los avisos de documento por vencer y vencido.
 *
 * Por vencer sale el día que le falta un mes; vencido, al día siguiente de la
 * fecha. Cada uno se queda {@link DIAS_DE_AVISO_DERIVADO} días con la fecha en
 * que salió. Lo que venció antes de eso no sale uno por uno: lo cuenta
 * {@link resumenSemanalDeDocumentos}.
 *
 * @param {Array.<object>} documentos Los de {@link documentosConVencimiento}.
 * @param {{fecha: string, momento: Date}} corte El corte de {@link corteDiario}.
 * @returns {Array.<object>} Un aviso por documento que entró a por vencer o venció en el periodo.
 */
export function avisosDeVencimientos(documentos, corte) {
  return documentos.flatMap((doc) => {
    const { estado, dias } = estadoDeVencimiento(doc.vencimiento, corte.fecha)
    const diasDesdeElAviso = estado === "vencido" ? -dias - 1 : DIAS_POR_VENCER - dias
    if (estado === "vigente" || diasDesdeElAviso >= DIAS_DE_AVISO_DERIVADO) return []

    const modulo = MODULOS_DE_DOCUMENTOS[doc.modulo]
    const vencido = estado === "vencido"
    return [
      {
        id: `${vencido ? "doc-vencido" : "doc-por-vencer"}-${doc.modulo}-${doc.duenoId}-${doc.clave}-${doc.vencimiento}`,
        categoria: vencido ? CATEGORIA_AVISO.DOC_VENCIDO : CATEGORIA_AVISO.DOC_POR_VENCER,
        tipo: vencido ? TIPO_AVISO.DOC_VENCIDO : TIPO_AVISO.DOC_POR_VENCER,
        titulo: `${vencido ? "Documento vencido" : "Documento por vencer"} · ${doc.documento}`,
        subtitulo: `${modulo.nombre} · ${doc.dueno}`,
        detalle: vencido
          ? `Venció el ${fechaCorta(doc.vencimiento)}`
          : `Vence el ${fechaCorta(doc.vencimiento)} (${dias === 0 ? "hoy" : `en ${contar(dias, "día", "días")}`})`,
        created_at: fechaLocal(new Date(corte.momento.getTime() - diasDesdeElAviso * MILISEGUNDOS_POR_DIA)),
        destino: { ruta: modulo.ruta },
      },
    ]
  })
}

/**
 * El corte semanal vigente: el último lunes a las 10:00 de Monterrey.
 *
 * @param {Date} ahora El momento actual.
 * @param {{zona?: string, hora?: number}} [opciones] Las de {@link corteDiario}.
 * @returns {{fecha: string, momento: Date}} El lunes del corte y el instante exacto.
 *
 * @example
 * corteSemanal(new Date("2026-11-26T20:00:00Z")).fecha // "2026-11-23"
 */
export function corteSemanal(ahora, opciones) {
  const corte = corteDiario(ahora, opciones)
  const diasDesdeElLunes = (new Date(diaUTC(corte.fecha)).getUTCDay() + 6) % 7
  return {
    fecha: new Date(diaUTC(corte.fecha) - diasDesdeElLunes * MILISEGUNDOS_POR_DIA).toISOString().slice(0, 10),
    momento: new Date(corte.momento.getTime() - diasDesdeElLunes * MILISEGUNDOS_POR_DIA),
  }
}

/**
 * El resumen de los lunes: cuántos documentos hay vencidos y por vencer en cada módulo.
 *
 * Si todo está al día no sale.
 *
 * @param {Array.<object>} documentos Los de {@link documentosConVencimiento}.
 * @param {{fecha: string, momento: Date}} semana El corte de {@link corteSemanal}.
 * @param {string} hoy Contra qué día se cuenta, `AAAA-MM-DD`.
 * @returns {Array.<object>} Cero o un aviso.
 */
export function resumenSemanalDeDocumentos(documentos, semana, hoy) {
  const conteo = Object.keys(MODULOS_DE_DOCUMENTOS).map((id) => {
    const estados = documentos
      .filter((d) => d.modulo === id)
      .map((d) => estadoDeVencimiento(d.vencimiento, hoy).estado)
    return {
      id,
      vencidos: estados.filter((e) => e === "vencido").length,
      porVencer: estados.filter((e) => e === "por_vencer").length,
    }
  })
  const vencidos = conteo.reduce((suma, m) => suma + m.vencidos, 0)
  const porVencer = conteo.reduce((suma, m) => suma + m.porVencer, 0)
  if (vencidos + porVencer === 0) return []

  return [
    {
      id: `doc-semanal-${semana.fecha}`,
      categoria: CATEGORIA_AVISO.DOC_SEMANAL,
      tipo: TIPO_AVISO.DOC_SEMANAL,
      titulo: "Resumen semanal de documentos",
      subtitulo: `${contar(vencidos, "vencido", "vencidos")} · ${porVencer} por vencer`,
      detalle: conteo
        .filter((m) => m.vencidos + m.porVencer > 0)
        .map(
          (m) =>
            `${MODULOS_DE_DOCUMENTOS[m.id].nombre}: ${juntar(
              [m.vencidos ? contar(m.vencidos, "vencido", "vencidos") : "", m.porVencer ? `${m.porVencer} por vencer` : ""],
              ", ",
            )}`,
        )
        .join(" · "),
      created_at: fechaLocal(semana.momento),
      destino: { ruta: MODULOS_DE_DOCUMENTOS.ima.ruta },
    },
  ]
}

/**
 * Un aviso por inspección reciente en la que el operador no reportó fallas.
 *
 * Avisa igual si el viaje llevaba caja o no.
 *
 * @param {Array.<object>} inspecciones Las inspecciones sin fallas, con `nomenclatura` si se conoce.
 * @param {Date} ahora Contra qué momento se mide la antigüedad.
 * @returns {Array.<object>} Los avisos de los últimos {@link DIAS_DE_AVISO_DERIVADO} días.
 */
export function avisosSinFallas(inspecciones, ahora) {
  const limite = fechaLocal(new Date(ahora.getTime() - DIAS_DE_AVISO_DERIVADO * MILISEGUNDOS_POR_DIA)).slice(0, 10)

  return inspecciones
    .filter((fila) => String(fila.fecha_creacion || "").slice(0, 10) >= limite)
    .map((fila) => ({
      id: `sin-fallas-${fila.cl_final_id}`,
      categoria: CATEGORIA_AVISO.SIN_FALLAS,
      tipo: TIPO_AVISO.MANTENIMIENTO,
      titulo: `Inspección sin fallas ${fila.nomenclatura || fila.trip_number || ""}`.trim(),
      subtitulo: juntar([
        fila.no_camion ? `Camión ${fila.no_camion}` : "",
        fila.no_caja ? `Caja ${fila.no_caja}` : "",
        fila.operador,
      ]),
      created_at: fila.fecha_creacion,
      destino: { ruta: "/mantenimiento?pestana=inspecciones&sub=sin-fallas" },
    }))
}

const llaveDeOperador = (nombre) =>
  nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

/**
 * Un aviso por operador que acumula más de un viaje sin inspección.
 *
 * El identificador lleva el viaje más reciente: cuando se suma otro, es un aviso nuevo
 * y vuelve a sonar; si la cuenta baja porque se inspeccionó uno anterior, no.
 *
 * @param {Array.<object>} viajes Los viajes terminados sin inspección.
 * @param {?Array.<string>} [operadoresActivos] Nombres de los operadores activos. Sin la lista no se filtra.
 * @returns {Array.<object>} Un aviso por operador con dos viajes o más.
 */
export function avisosSinInspeccion(viajes, operadoresActivos = null) {
  const activos = operadoresActivos?.length ? new Set(operadoresActivos.map((uno) => llaveDeOperador(String(uno)))) : null
  const porOperador = new Map()

  for (const viaje of viajes) {
    const operador = String(viaje.operador || "").trim()
    if (!operador) continue
    const llave = llaveDeOperador(operador)
    if (activos && !activos.has(llave)) continue
    const grupo = porOperador.get(llave) ?? { operador, viajes: [] }
    grupo.viajes.push(viaje)
    porOperador.set(llave, grupo)
  }

  return [...porOperador]
    .filter(([, grupo]) => grupo.viajes.length > 1)
    .map(([llave, grupo]) => {
      const ultimo = grupo.viajes.reduce((a, b) =>
        String(b.creation_date || "") > String(a.creation_date || "") ? b : a,
      )
      return {
        id: `sin-inspeccion-${llave}-v${ultimo.viaje_id ?? ultimo.nomenclatura ?? ""}`,
        categoria: CATEGORIA_AVISO.SIN_INSPECCION,
        tipo: TIPO_AVISO.MANTENIMIENTO,
        titulo: "Viajes sin inspección",
        subtitulo: `${grupo.operador} · ${grupo.viajes.length} viajes`,
        detalle: resumirLista(grupo.viajes.map((viaje) => viaje.nomenclatura).filter(Boolean)),
        created_at: ultimo.creation_date,
        destino: { ruta: "/mantenimiento?pestana=inspecciones&sub=sin-inspeccion" },
      }
    })
}

const horaCorta = (texto) => {
  const [fecha, hora = ""] = String(texto).split(/[ T]/)
  const [, mes, dia] = fecha.split("-")
  return mes && dia ? `${dia}/${mes}${hora ? ` ${hora.slice(0, 5)}` : ""}` : ""
}

/**
 * Un aviso por viaje programado.
 *
 * `programacion_trips` no guarda cuándo se creó cada renglón, así que la fecha
 * del aviso es la primera vez que esta persona lo vio; `vistas` es esa memoria.
 *
 * @param {Array.<object>} programaciones Lo que devuelve `Programacion_viajes.php`.
 * @param {object} vistas Fecha de primera vista por id de programación.
 * @param {Date} ahora El instante actual.
 * @param {number} pestana El `tabValue` de Programación, para abrirla desde el aviso.
 * @returns {{avisos: Array.<object>, vistas: object}} Los avisos y la memoria actualizada.
 */
export function avisosDeProgramacion(programaciones, vistas, ahora, pestana) {
  const ahoraLocal = fechaLocal(ahora)
  const nuevasVistas = {}

  const avisos = programaciones.map((una) => {
    const creado = vistas?.[una.id] || ahoraLocal
    nuevasVistas[una.id] = creado
    return {
      id: `programacion-${una.id}`,
      categoria: CATEGORIA_AVISO.VIAJE_PROGRAMADO,
      tipo: TIPO_AVISO.PROGRAMACION,
      titulo: "Viaje programado",
      subtitulo: juntar([
        una.nombre_compania || una.destino,
        una.truck_unidad ? `Camión ${una.truck_unidad}` : "",
        una.driver_nombre,
      ]),
      detalle: juntar([
        una.destino && una.nombre_compania ? una.destino : "",
        una.salida ? `Sale ${horaCorta(una.salida)}` : "",
      ]),
      created_at: creado,
      destino: { ruta: "/admin-trips", pestanaViajes: pestana },
    }
  })

  return { avisos, vistas: nuevasVistas }
}

/**
 * El nombre de un tipo de documento como se lee en pantalla.
 *
 * @param {string} tipo El `tipo_documento` del servidor.
 * @returns {string} En mayúsculas y sin guiones bajos.
 *
 * @example
 * nombreDeDocumento("orden_retiro") // "ORDEN RETIRO"
 */
export function nombreDeDocumento(tipo) {
  return String(tipo || "").replace(/_/g, " ").trim().toUpperCase()
}

/**
 * Todos los documentos que un viaje tiene adjuntos, de todas sus etapas.
 *
 * Incluye el BL firmado de cada parada, que llega aparte.
 *
 * @param {object} viaje Un viaje de `getPaginated`.
 * @returns {Array.<{id: string, tipo: string}>} Los documentos.
 */
export function documentosDeViaje(viaje) {
  return (viaje.etapas || []).flatMap((etapa) => [
    ...(etapa.documentos_adjuntos || []).map((doc) => ({
      id: String(doc.document_id),
      tipo: doc.tipo_documento,
    })),
    ...(etapa.stops_in_transit || [])
      .filter((parada) => parada.bl_firmado_doc?.document_id)
      .map((parada) => ({ id: String(parada.bl_firmado_doc.document_id), tipo: "bl_firmado" })),
  ])
}

const textoDeFaltantes = (viaje) => {
  const faltantes = (viaje.etapas || []).flatMap((etapa) =>
    Array.isArray(etapa.documentos_faltantes_lista) ? etapa.documentos_faltantes_lista : [],
  )
  return faltantes.length > 0
    ? `Faltan ${faltantes.length}: ${faltantes.map(nombreDeDocumento).join(", ")}`
    : "Documentos completos"
}

/**
 * Un aviso por viaje que está en despacho, con los documentos que le faltan.
 *
 * @param {Array.<object>} viajes Los viajes de la pestaña Despacho.
 * @param {number} pestana El `tabValue` de Despacho, para abrirla desde el aviso.
 * @returns {Array.<object>} Los avisos.
 */
export function avisosDeDespacho(viajes, pestana) {
  return viajes.map((viaje) => ({
    id: `despacho-${viaje.trip_id}`,
    categoria: CATEGORIA_AVISO.VIAJE_DESPACHO,
    tipo: TIPO_AVISO.DESPACHO,
    titulo: `Viaje en despacho ${viaje.trip_number || ""}`.trim(),
    subtitulo: juntar([viaje.truck_unidad ? `Camión ${viaje.truck_unidad}` : "", viaje.driver_nombre]),
    detalle: textoDeFaltantes(viaje),
    created_at: viaje.creation_date,
    destino: { ruta: "/admin-trips", pestanaViajes: pestana },
  }))
}

/**
 * Detecta los documentos que se agregaron a los viajes en despacho.
 *
 * Compara contra lo último que se vio (`base`). Los que entraron juntos a un
 * mismo viaje salen en un solo aviso, que además dice qué sigue faltando. La
 * primera vez —sin `base`— y los viajes que aparecen por primera vez solo se
 * anotan: avisar de documentos que ya estaban sería ruido.
 *
 * @param {Array.<object>} viajes Los viajes de la pestaña Despacho.
 * @param {(object|null)} base Ids de documento conocidos por viaje, o `null` la primera vez.
 * @param {Date} ahora El instante actual; es la fecha que llevan los avisos.
 * @param {number} pestana El `tabValue` de Despacho.
 * @returns {{avisos: Array.<object>, base: object}} Los avisos nuevos y la base actualizada.
 */
export function avisosDeDocumentos(viajes, base, ahora, pestana) {
  const creado = fechaLocal(ahora)
  const nuevaBase = {}
  const avisos = []

  for (const viaje of viajes) {
    const documentos = documentosDeViaje(viaje)
    const llave = String(viaje.trip_id)
    nuevaBase[llave] = documentos.map((doc) => doc.id)
    if (!base?.[llave]) continue

    const conocidos = new Set(base[llave])
    const agregados = documentos.filter((doc) => !conocidos.has(doc.id))
    if (agregados.length === 0) continue

    avisos.push({
      id: `documentos-${llave}-${agregados.map((doc) => doc.id).sort().join("-")}`,
      categoria: CATEGORIA_AVISO.VIAJE_DOCUMENTOS,
      tipo: TIPO_AVISO.DOCUMENTOS,
      titulo:
        agregados.length === 1
          ? `Documento agregado ${viaje.trip_number || ""}`.trim()
          : `${agregados.length} documentos agregados ${viaje.trip_number || ""}`.trim(),
      subtitulo: agregados.map((doc) => nombreDeDocumento(doc.tipo)).join(", "),
      detalle: textoDeFaltantes(viaje),
      created_at: creado,
      destino: { ruta: "/admin-trips", pestanaViajes: pestana },
    })
  }

  return { avisos, base: nuevaBase }
}

/**
 * Tira los avisos viejos y limita cuántos se guardan.
 *
 * @param {Array.<object>} avisos Los avisos, del más nuevo al más viejo.
 * @param {Date} ahora Contra qué momento se mide la antigüedad.
 * @param {number} [maximo=60] Cuántos conservar como mucho.
 * @returns {Array.<object>} Los que siguen vigentes.
 */
export function recortarAvisos(avisos, ahora, maximo = 60) {
  const limite = fechaLocal(new Date(ahora.getTime() - DIAS_DE_AVISO_DERIVADO * MILISEGUNDOS_POR_DIA))
  return avisos.filter((aviso) => String(aviso.created_at) >= limite).slice(0, maximo)
}

/**
 * Cuánto texto del comentario se muestra en el aviso.
 *
 * @type {number}
 */
export const LARGO_COMENTARIO_AVISO = 140

/**
 * Pasa una fecha de la bitácora (UTC) a la hora de la oficina, con el formato de PHP.
 *
 * @param {string} fechaUtc `AAAA-MM-DD HH:mm:ss` en UTC.
 * @param {string} [zona] Zona horaria.
 * @returns {string} `AAAA-MM-DD HH:mm:ss` en esa zona, o `""` si no se entiende.
 *
 * @example
 * fechaUtcALocal("2026-12-17 20:53:28") // "2026-12-17 14:53:28"
 */
export function fechaUtcALocal(fechaUtc, zona = ZONA_AVISOS) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(fechaUtc || ""))
  if (!m) return ""
  const r = relojEnZona(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])), zona)
  return `${r.anio}-${dosDigitos(r.mes)}-${dosDigitos(r.dia)} ${dosDigitos(r.hora)}:${dosDigitos(r.minuto)}:${dosDigitos(r.segundo)}`
}

/**
 * Horas de diferencia entre MySQL y UTC: el servidor corre en hora de Arizona, sin
 * horario de verano.
 *
 * @type {number}
 */
export const HORAS_DEL_SERVIDOR = -7

/**
 * Pasa una fecha que puso MySQL (`NOW()`) a la hora de la oficina.
 *
 * @param {string} fecha `AAAA-MM-DD HH:mm:ss` en hora del servidor.
 * @param {string} [zona] Zona horaria.
 * @returns {string} La fecha en esa zona, o la misma si no se entiende.
 *
 * @example
 * fechaServidorALocal("2026-12-14 08:11:42") // "2026-12-14 09:11:42"
 */
export function fechaServidorALocal(fecha, zona = ZONA_AVISOS) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(fecha || ""))
  if (!m) return String(fecha || "")
  const utc = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - HORAS_DEL_SERVIDOR, +m[5], +m[6]))
  return fechaUtcALocal(utc.toISOString().slice(0, 19), zona)
}

const agruparPorViaje = (notificaciones) => {
  const grupos = new Map()
  for (const una of notificaciones) {
    const llave = una.trip_id ? `viaje-${una.trip_id}` : `aviso-${una.id}`
    grupos.set(llave, [...(grupos.get(llave) ?? []), una])
  }
  return [...grupos.values()]
}

/**
 * Junta los BL firmados de un mismo viaje en un aviso: el servidor crea uno por archivo.
 *
 * Conserva el identificador del más nuevo, así que otro archivo vuelve a contar como sin leer.
 *
 * @param {Array.<object>} notificaciones Las de `Notifications.php` · getAll.
 * @returns {Array.<object>} Una por viaje, con `documentos` y la hora de la oficina.
 */
export function avisosDeBL(notificaciones) {
  return agruparPorViaje(notificaciones).map((grupo) => {
    const ultimo = grupo.reduce((a, b) => (Number(b.id) > Number(a.id) ? b : a))
    return { ...ultimo, documentos: grupo.length, created_at: fechaServidorALocal(ultimo.created_at) }
  })
}

/**
 * Los textos para anunciar los BL recién llegados, uno por viaje.
 *
 * @param {Array.<object>} notificaciones Las de `Notifications.php` · getNew.
 * @returns {Array.<string>} Los textos.
 */
export function anunciosDeBL(notificaciones) {
  return agruparPorViaje(notificaciones).map((grupo) =>
    grupo.length === 1 ? grupo[0].mensaje : `${grupo[0].mensaje} (${grupo.length} archivos)`,
  )
}

const recortar = (texto, largo) => {
  const limpio = String(texto ?? "").replace(/\s+/g, " ").trim()
  return limpio.length > largo ? `${limpio.slice(0, largo - 1).trimEnd()}…` : limpio
}

const autorDeComentario = (c) => {
  if (c.autor) return c.autor
  return String(c.app || "").toLowerCase().startsWith("movil") ? "Desde el celular" : "Sin usuario"
}

/**
 * Un aviso por cada comentario de etapa que se escribió o cambió.
 *
 * Los da `Notifications.php` → `getComentariosViaje`, que los saca de la bitácora. A
 * quien escribió el comentario no le avisa.
 *
 * @param {Array.<object>} comentarios Los comentarios de los últimos 14 días.
 * @param {object} [opciones] Ajustes.
 * @param {(string|number)} [opciones.usuarioId] Quién tiene la sesión.
 * @returns {Array.<object>} Los avisos.
 */
export function avisosDeComentarios(comentarios, { usuarioId } = {}) {
  return comentarios
    .filter((c) => c.comentario && !(usuarioId && String(c.usuario_id) === String(usuarioId)))
    .map((c) => {
      const viaje = c.nomenclatura || (c.trip_id ? `viaje ${c.trip_id}` : "viaje")
      const etapa = c.stage_number ? ` · Etapa ${c.stage_number}` : ""
      return {
        id: `comentario-${c.id}`,
        categoria: CATEGORIA_AVISO.VIAJE_COMENTARIO,
        tipo: TIPO_AVISO.COMENTARIO,
        titulo: `${c.nuevo ? "Comentario nuevo" : "Comentario cambiado"} ${viaje}${etapa}`,
        subtitulo: `«${recortar(c.comentario, LARGO_COMENTARIO_AVISO)}»`,
        detalle: juntar([autorDeComentario(c), c.nuevo || !c.anterior ? "" : `Antes: «${recortar(c.anterior, 60)}»`]),
        created_at: fechaUtcALocal(c.fecha_utc),
        destino: { ruta: c.trip_id ? `/edit-trip/${c.trip_id}` : "/admin-trips" },
      }
    })
}

/**
 * Un aviso por viaje de EE. UU. que pasó de In Transit a Almost Over sin ninguna carga de diesel.
 *
 * Los da `Notifications.php` → `getViajesSinDiesel`, que los saca de la bitácora. El aviso
 * desaparece cuando el servidor deja de mandarlo: al capturar una carga o a los 14 días.
 *
 * @param {Array.<object>} viajes Los viajes sin diesel.
 * @returns {Array.<object>} Los avisos.
 */
export function avisosSinDiesel(viajes) {
  return viajes.map((v) => ({
    id: `sin-diesel-${v.trip_id}`,
    categoria: CATEGORIA_AVISO.VIAJE_SIN_DIESEL,
    tipo: TIPO_AVISO.SIN_DIESEL,
    titulo: `Viaje sin diesel ${v.nomenclatura || `#${v.trip_id}`}`,
    subtitulo: juntar([v.camion ? `Camión ${v.camion}` : "", v.operador]) || "Sin camión ni operador",
    detalle: `Pasó a Almost Over sin ninguna carga de diesel${v.autor ? ` · ${v.autor}` : ""}`,
    created_at: fechaUtcALocal(v.fecha_utc),
    destino: { ruta: `/detalle-diesel/${v.trip_id}` },
  }))
}

const resumenDeGastoAviso = (gasto) => {
  const monto =
    gasto?.monto === null || gasto?.monto === undefined
      ? ""
      : `${Number(gasto.monto).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${gasto.moneda === "MXN" ? "MXN" : "USD"}`
  return juntar([gasto?.proveedor || gasto?.descripcion || "", gasto?.fecha || "", monto]) || "Gasto sin datos"
}

/**
 * Pestaña del Administrador gastos que abren los avisos de solicitudes.
 *
 * @type {string}
 */
export const PESTANA_SOLICITUDES_GASTOS = "solicitudes"

/**
 * Un aviso por solicitud de eliminación pendiente, para quien revisa. No le avisa a quien
 * la pidió aunque también pueda revisar.
 *
 * @param {Array.<object>} solicitudes Las de `solicitudes_gastos.php` → `listar`.
 * @param {object} [opciones] Ajustes.
 * @param {(string|number)} [opciones.usuarioId] Quién tiene la sesión.
 * @returns {Array.<object>} Los avisos.
 */
export function avisosDeSolicitudesPendientes(solicitudes, { usuarioId } = {}) {
  return solicitudes
    .filter((s) => s.estado === "pendiente" && !(usuarioId && String(s.solicitado_por) === String(usuarioId)))
    .map((s) => ({
      id: `solicitud-gasto-${s.id}`,
      categoria: CATEGORIA_AVISO.GASTO_ELIMINACION,
      tipo: TIPO_AVISO.SOLICITUD_ELIMINACION,
      titulo: `Solicitud para eliminar el gasto #${s.id_gasto}`,
      subtitulo: resumenDeGastoAviso(s.gasto),
      detalle: `${s.solicitante || "Alguien"}: «${recortar(s.motivo, 90)}»`,
      created_at: fechaUtcALocal(s.solicitado_en),
      destino: { ruta: "/admin-gastos-generales", estado: { pestana: PESTANA_SOLICITUDES_GASTOS } },
    }))
}

/**
 * Un aviso por cada solicitud propia que ya se resolvió (14 días), con quién y su nota.
 *
 * @param {Array.<object>} solicitudes Las de `solicitudes_gastos.php` → `mias`.
 * @returns {Array.<object>} Los avisos.
 */
export function avisosDeMisSolicitudes(solicitudes) {
  return solicitudes
    .filter((s) => s.estado === "aprobada" || s.estado === "rechazada")
    .map((s) => {
      const aprobada = s.estado === "aprobada"
      return {
        id: `solicitud-gasto-resuelta-${s.id}`,
        categoria: CATEGORIA_AVISO.GASTO_ELIMINACION_RESUELTA,
        tipo: TIPO_AVISO.SOLICITUD_RESUELTA,
        titulo: aprobada ? `Se eliminó el gasto #${s.id_gasto}` : `No se eliminó el gasto #${s.id_gasto}`,
        subtitulo: aprobada ? "Tu solicitud se aprobó" : "Tu solicitud se rechazó",
        detalle: [s.revisor, s.nota_revision ? `«${recortar(s.nota_revision, 90)}»` : ""].filter(Boolean).join(": "),
        created_at: fechaUtcALocal(s.revisado_en),
        destino: { ruta: "/admin-gastos-generales" },
      }
    })
}
