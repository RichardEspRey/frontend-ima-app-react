import { useEffect, useMemo, useState } from "react"
import { useQueries, useQuery } from "@tanstack/react-query"

import { obtenerDocumentos } from "../../../entities/document"
import { useConductoresActivos } from "../../../entities/driver"
import { LLAVE_SOLICITUDES, TIPO_REGISTRO, listarSolicitudes, llaveResumen, misSolicitudes, obtenerResumen } from "../../../entities/expense"
import {
  LLAVE_MANTENIMIENTO,
  LLAVE_SIN_FALLAS,
  LLAVE_SIN_INSPECCION,
  obtenerInspeccionesSinFallas,
  obtenerNomenclaturas,
  obtenerViajesSinInspeccion,
  useRecibeAvisoInspeccion,
} from "../../../entities/maintenance-point"
import {
  avisosDeComentarios,
  avisosDeMisSolicitudes,
  avisosDeSolicitudesPendientes,
  avisosDeDespacho,
  avisosDeDiesel,
  avisosDeDocumentos,
  avisosDeProgramacion,
  avisosDeSafety,
  avisosDeVencimientos,
  avisosSinFallas,
  avisosSinDiesel,
  avisosSinInspeccion,
  CATEGORIA_AVISO,
  categoriasPorDefecto,
  corteDiario,
  corteSemanal,
  documentosConVencimiento,
  obtenerComentariosViaje,
  obtenerViajesSinDiesel,
  recortarAvisos,
  resumenSemanalDeDocumentos,
  useAvisosDelServidor,
  useMisCategorias,
} from "../../../entities/notification"
import { LLAVE_SAFETY, obtenerViajesSafety } from "../../../entities/safety"
import { LLAVE_PROGRAMACIONES, obtenerProgramaciones } from "../../../entities/schedule"
import { PESTANA_PROGRAMACION, obtenerViajes } from "../../../entities/trip"
import { TIPO_UNIDAD, obtenerUnidades } from "../../../entities/unit"
import { PERMISOS, useSesion } from "../../../shared/auth"
import { intervaloSegunVentana, sondear } from "../../../shared/lib/sondeo"

/**
 * El `tabValue` de la pestaña Despacho de Viajes.
 *
 * @type {number}
 */
export const PESTANA_DESPACHO = 1

/**
 * Cada cuánto se revisa si ya dieron las 10:00 del corte diario (diesel y Safety).
 *
 * Revisar no cuesta una petición: solo se mira el reloj. Al servidor se le
 * pregunta una vez por corte.
 *
 * @type {number}
 */
export const INTERVALO_CORTE_MS = 60_000

/**
 * Cada cuánto se piden las inspecciones sin fallas y los viajes sin inspección.
 *
 * @type {number}
 */
export const INTERVALO_MANTENIMIENTO_MS = 5 * 60_000

/**
 * Cada cuánto se piden las programaciones y los viajes en despacho.
 *
 * @type {number}
 */
export const INTERVALO_VIAJES_MS = 2 * 60_000

/**
 * Lo mismo que {@link INTERVALO_VIAJES_MS}, con la ventana oculta.
 *
 * @type {number}
 */
export const INTERVALO_VIAJES_OCULTA_MS = 5 * 60_000

/**
 * Dónde guarda el navegador cuándo vio esta persona cada programación.
 *
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @returns {string} La llave de `localStorage`.
 */
export const llaveProgramacionesVistas = (idUsuario) => `avisos-programacion-${idUsuario}`

/**
 * Dónde guarda el navegador los documentos ya vistos de los viajes en despacho.
 *
 * @param {(string|number)} idUsuario Identificador de la persona.
 * @returns {string} La llave de `localStorage`.
 */
export const llaveDocumentosVistos = (idUsuario) => `avisos-documentos-${idUsuario}`

const leer = (llave, porDefecto) => {
  try {
    return JSON.parse(localStorage.getItem(llave) || "null") ?? porDefecto
  } catch {
    return porDefecto
  }
}

const guardar = (llave, valor) => {
  try {
    localStorage.setItem(llave, JSON.stringify(valor))
  } catch {
    return
  }
}

/**
 * Trae las programaciones y las convierte en avisos fechados.
 *
 * @param {object} parametros Datos de la consulta.
 * @param {(string|number)} parametros.idUsuario De quién es la memoria de lo visto.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array.<object>>} Los avisos de programación.
 */
export async function consultarAvisosDeProgramacion({ idUsuario, signal }) {
  const llave = llaveProgramacionesVistas(idUsuario)
  const programaciones = await obtenerProgramaciones({ signal })
  const { avisos, vistas } = avisosDeProgramacion(programaciones, leer(llave, {}), new Date(), PESTANA_PROGRAMACION)
  guardar(llave, vistas)
  return avisos
}

/**
 * Trae los viajes en despacho y saca sus avisos: el viaje y sus documentos nuevos.
 *
 * Los avisos de documentos no existen en el servidor: salen de comparar contra
 * lo último que esta persona vio, y por eso se guardan en el navegador.
 *
 * @param {object} parametros Datos de la consulta.
 * @param {object} parametros.usuario Quién consulta.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array.<object>>} Los avisos de despacho y de documentos.
 */
export async function consultarAvisosDeDespacho({ usuario, signal }) {
  const llave = llaveDocumentosVistos(usuario.id)
  const { viajes } = await obtenerViajes({
    pestana: PESTANA_DESPACHO,
    pagina: 0,
    porPagina: 100,
    filtros: { filterDirection: "All" },
    usuario,
    signal,
  })

  const ahora = new Date()
  const guardado = leer(llave, { base: null, avisos: [] })
  const { avisos: nuevos, base } = avisosDeDocumentos(viajes, guardado.base, ahora, PESTANA_DESPACHO)
  const deDocumentos = recortarAvisos([...nuevos, ...(guardado.avisos ?? [])], ahora)
  guardar(llave, { base, avisos: deDocumentos })

  return [...avisosDeDespacho(viajes, PESTANA_DESPACHO), ...deDocumentos]
}

/**
 * Trae los comentarios de etapa recientes y los convierte en avisos, sin los de quien consulta.
 *
 * @param {object} parametros Datos de la consulta.
 * @param {(string|number)} parametros.idUsuario Quién consulta.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array.<object>>} Los avisos de comentarios.
 */
export async function consultarAvisosDeComentarios({ idUsuario, signal }) {
  const comentarios = await obtenerComentariosViaje({ signal })
  return avisosDeComentarios(comentarios, { usuarioId: idUsuario })
}

/**
 * Trae los viajes de EE. UU. que pasaron a Almost Over sin diesel y los convierte en avisos.
 *
 * @param {object} [parametros] Datos de la consulta.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array.<object>>} Los avisos de viajes sin diesel.
 */
export async function consultarAvisosSinDiesel({ signal } = {}) {
  return avisosSinDiesel(await obtenerViajesSinDiesel({ signal }))
}

/**
 * Trae los expedientes de IMA, Conductores, Camiones y Cajas y saca sus documentos con vencimiento.
 *
 * @param {object} [parametros] Datos de la consulta.
 * @param {AbortSignal} [parametros.signal] Señal de cancelación.
 * @returns {Promise.<Array.<object>>} Los documentos de `documentosConVencimiento`.
 */
export async function consultarDocumentosConVencimiento({ signal } = {}) {
  const [ima, conductores, camiones, cajas] = await Promise.all([
    obtenerDocumentos({ signal }),
    obtenerUnidades({ tipo: TIPO_UNIDAD.CONDUCTOR, signal }),
    obtenerUnidades({ tipo: TIPO_UNIDAD.CAMION, signal }),
    obtenerUnidades({ tipo: TIPO_UNIDAD.CAJA, signal }),
  ])
  return documentosConVencimiento({ ima, conductores, camiones, cajas })
}

/**
 * El día del corte diario vigente, que cambia solo al dar las 10:00.
 *
 * @returns {{fecha: string, momento: Date}} El corte de `corteDiario`.
 */
function useCorteDiario() {
  const [corte, setCorte] = useState(() => corteDiario(new Date()))

  useEffect(
    () =>
      sondear(
        () => {
          const actual = corteDiario(new Date())
          setCorte((previo) => (previo.fecha === actual.fecha ? previo : actual))
        },
        { visibleMs: INTERVALO_CORTE_MS, alIniciar: false },
      ),
    [],
  )

  return corte
}

/**
 * Los avisos de la campana, por fuente.
 *
 * Los calcula el servidor (`getMisAvisos`). La fuente que no tenga al día se calcula aquí
 * con datos que la API ya devuelve, con las mismas reglas y los mismos identificadores.
 *
 * Son seis fuentes y trece avisos; cada aviso tiene su lista de personas en
 * Notificaciones manager (`Notifications.php`), y una fuente solo se consulta si la
 * persona recibe alguno de los suyos:
 *
 * - **Diesel**: State pending y Fleet One pending acumulados, una vez al día a
 *   las 10:00 de Monterrey.
 * - **Safety**: los viajes sin Libro Electrónico, sin Reporte Diesel y sin
 *   Reporte PC Miller, uno por columna, también a las 10:00.
 * - **Documentos**: los de IMA, Conductores, Camiones y Cajas que entran a por
 *   vencer (un mes antes) o vencen, y el resumen de cada lunes a las 10:00.
 * - **Mantenimiento**: las inspecciones sin fallas y los operadores con más de
 *   un viaje sin inspección.
 * - **Programación**: cada viaje programado.
 * - **Despacho**: cada viaje que entra y cada tanda de documentos que se le agrega.
 *
 * Mientras llega esa lista no se consulta nada: con una provisional, las fuentes se pedían
 * dos veces y avisos viejos sonaban como nuevos. Si `Notifications.php` no responde se reparte como antes de que existieran las
 * listas: por permiso de pantalla y por la suscripción a Inspecciones.
 *
 * Lo usan el aviso emergente y la campana; comparten caché, así que montarlo dos
 * veces no duplica peticiones.
 *
 * @returns {{fuentes: Array.<{id: string, avisos: Array.<object>, cargados: boolean}>, avisos: Array.<object>}}
 *   Cada fuente por separado —para anunciar solo lo nuevo de cada una— y todos los avisos juntos.
 */
export function useAvisosDerivados() {
  const { usuario, can } = useSesion()
  const idUsuario = usuario?.id
  const conSesion = Boolean(idUsuario)

  const suscritoAInspecciones = useRecibeAvisoInspeccion(idUsuario)
  const servidor = useAvisosDelServidor(idUsuario)
  const { data: consultadas, isError: sinListas } = useMisCategorias(
    servidor.listo && !servidor.categorias ? idUsuario : undefined,
  )
  const delServidor = servidor.categorias ?? consultadas
  const enServidor = servidor.fuentes
  const categorias = useMemo(
    () =>
      delServidor || !sinListas
        ? new Set(delServidor ?? [])
        : categoriasPorDefecto({
            veDiesel: conSesion && can(PERMISOS.GASTOS_DIESEL),
            recibeInspecciones: suscritoAInspecciones,
            veProgramacion: conSesion && can(PERMISOS.VIAJES_TAB_PROGRAMACION),
            veDespacho: conSesion && can(PERMISOS.VIAJES_TAB_DESPACHO),
            veViajes: conSesion && can(PERMISOS.VIAJES_ADMIN),
            revisaGastos: conSesion && can(PERMISOS.GASTOS_ELIMINAR),
            veGastos: conSesion && can(PERMISOS.GASTOS_ADMIN_GENERAL),
            veSafety: conSesion && can(PERMISOS.SAFETY_GENERAL),
            veDocumentos:
              conSesion &&
              [PERMISOS.IMA_DOCUMENTOS, PERMISOS.IMA_CONDUCTORES, PERMISOS.IMA_CAMIONES, PERMISOS.IMA_CAJAS].some(
                (permiso) => can(permiso),
              ),
          }),
    [delServidor, sinListas, conSesion, can, suscritoAInspecciones],
  )
  const recibe = (...lista) => conSesion && lista.some((categoria) => categorias.has(categoria))

  const veDiesel = !enServidor.diesel && recibe(CATEGORIA_AVISO.DIESEL_STATE, CATEGORIA_AVISO.DIESEL_FLEETONE)
  const recibeInspecciones = !enServidor.mantenimiento && recibe(CATEGORIA_AVISO.SIN_FALLAS, CATEGORIA_AVISO.SIN_INSPECCION)
  const veProgramacion = !enServidor.programacion && recibe(CATEGORIA_AVISO.VIAJE_PROGRAMADO)
  const veDespacho = !enServidor.despacho && recibe(CATEGORIA_AVISO.VIAJE_DESPACHO, CATEGORIA_AVISO.VIAJE_DOCUMENTOS)
  const veComentarios = !enServidor.comentarios && recibe(CATEGORIA_AVISO.VIAJE_COMENTARIO)
  const veSinDiesel = !enServidor["sin-diesel"] && recibe(CATEGORIA_AVISO.VIAJE_SIN_DIESEL)
  const veSolicitudesGastos = !enServidor["solicitudes-gastos"] && recibe(CATEGORIA_AVISO.GASTO_ELIMINACION)
  const veMisSolicitudesGastos = !enServidor["mis-solicitudes-gastos"] && recibe(CATEGORIA_AVISO.GASTO_ELIMINACION_RESUELTA)
  const veSafety = !enServidor.safety && recibe(
    CATEGORIA_AVISO.SAFETY_LIBRO,
    CATEGORIA_AVISO.SAFETY_DIESEL,
    CATEGORIA_AVISO.SAFETY_PCMILLER,
  )
  const veDocumentos = !enServidor.documentos && recibe(CATEGORIA_AVISO.DOC_POR_VENCER, CATEGORIA_AVISO.DOC_VENCIDO, CATEGORIA_AVISO.DOC_SEMANAL)

  const documentosEnServidor = Boolean(enServidor.despacho)
  useEffect(() => {
    if (idUsuario && documentosEnServidor) guardar(llaveDocumentosVistos(idUsuario), null)
  }, [idUsuario, documentosEnServidor])

  const corte = useCorteDiario()
  const diesel = useQuery({
    queryKey: [...llaveResumen(TIPO_REGISTRO.DIESEL), "avisos", corte.fecha],
    queryFn: ({ signal }) => obtenerResumen({ tipo: TIPO_REGISTRO.DIESEL, signal }),
    select: (viajes) => avisosDeDiesel(viajes, corte),
    enabled: veDiesel,
    staleTime: Infinity,
    meta: { silencioso: true },
  })

  const safety = useQuery({
    queryKey: [...LLAVE_SAFETY, "avisos", corte.fecha],
    queryFn: ({ signal }) => obtenerViajesSafety({ signal }),
    select: (viajes) => avisosDeSafety(viajes, corte),
    enabled: veSafety,
    staleTime: Infinity,
    meta: { silencioso: true },
  })

  const documentos = useQuery({
    queryKey: ["avisos", "documentos", corte.fecha],
    queryFn: ({ signal }) => consultarDocumentosConVencimiento({ signal }),
    select: (lista) => [
      ...avisosDeVencimientos(lista, corte),
      ...resumenSemanalDeDocumentos(lista, corteSemanal(corte.momento), corte.fecha),
    ],
    enabled: veDocumentos,
    staleTime: Infinity,
    meta: { silencioso: true },
  })

  const [sinFallas, sinInspeccion] = useQueries({
    queries: [
      { queryKey: LLAVE_SIN_FALLAS, queryFn: ({ signal }) => obtenerInspeccionesSinFallas({ signal }) },
      { queryKey: LLAVE_SIN_INSPECCION, queryFn: ({ signal }) => obtenerViajesSinInspeccion({ signal }) },
    ].map((consulta) => ({
      ...consulta,
      enabled: recibeInspecciones,
      refetchInterval: INTERVALO_MANTENIMIENTO_MS,
      refetchIntervalInBackground: true,
      meta: { silencioso: true },
    })),
  })
  const { data: nomenclaturas } = useQuery({
    queryKey: [...LLAVE_MANTENIMIENTO, "nomenclaturas"],
    queryFn: ({ signal }) => obtenerNomenclaturas({ signal }),
    enabled: recibeInspecciones,
    staleTime: INTERVALO_MANTENIMIENTO_MS,
    meta: { silencioso: true },
  })

  const programacion = useQuery({
    queryKey: [...LLAVE_PROGRAMACIONES, "avisos", idUsuario],
    queryFn: ({ signal }) => consultarAvisosDeProgramacion({ idUsuario, signal }),
    enabled: veProgramacion,
    refetchInterval: intervaloSegunVentana(INTERVALO_VIAJES_MS, INTERVALO_VIAJES_OCULTA_MS),
    refetchIntervalInBackground: true,
    staleTime: 0,
    meta: { silencioso: true },
  })

  const despacho = useQuery({
    queryKey: ["viajes", "avisos-despacho", idUsuario],
    queryFn: ({ signal }) => consultarAvisosDeDespacho({ usuario, signal }),
    enabled: veDespacho,
    refetchInterval: intervaloSegunVentana(INTERVALO_VIAJES_MS, INTERVALO_VIAJES_OCULTA_MS),
    refetchIntervalInBackground: true,
    staleTime: 0,
    meta: { silencioso: true },
  })

  const comentarios = useQuery({
    queryKey: ["viajes", "avisos-comentarios", idUsuario],
    queryFn: ({ signal }) => consultarAvisosDeComentarios({ idUsuario, signal }),
    enabled: veComentarios,
    refetchInterval: intervaloSegunVentana(INTERVALO_VIAJES_MS, INTERVALO_VIAJES_OCULTA_MS),
    refetchIntervalInBackground: true,
    staleTime: 0,
    meta: { silencioso: true },
  })

  const sinDiesel = useQuery({
    queryKey: ["viajes", "avisos-sin-diesel", idUsuario],
    queryFn: ({ signal }) => consultarAvisosSinDiesel({ signal }),
    enabled: veSinDiesel,
    refetchInterval: intervaloSegunVentana(INTERVALO_VIAJES_MS, INTERVALO_VIAJES_OCULTA_MS),
    refetchIntervalInBackground: true,
    staleTime: 0,
    meta: { silencioso: true },
  })

  const solicitudesGastos = useQuery({
    queryKey: [...LLAVE_SOLICITUDES, "avisos", idUsuario],
    queryFn: async ({ signal }) =>
      avisosDeSolicitudesPendientes(await listarSolicitudes({ estado: "pendiente", signal }), { usuarioId: idUsuario }),
    enabled: veSolicitudesGastos,
    refetchInterval: intervaloSegunVentana(INTERVALO_VIAJES_MS, INTERVALO_VIAJES_OCULTA_MS),
    refetchIntervalInBackground: true,
    staleTime: 0,
    retry: false,
    meta: { silencioso: true },
  })

  const misSolicitudesGastos = useQuery({
    queryKey: [...LLAVE_SOLICITUDES, "mias", idUsuario],
    queryFn: async ({ signal }) => avisosDeMisSolicitudes(await misSolicitudes({ signal })),
    enabled: veMisSolicitudesGastos,
    refetchInterval: intervaloSegunVentana(INTERVALO_VIAJES_MS, INTERVALO_VIAJES_OCULTA_MS),
    refetchIntervalInBackground: true,
    staleTime: 0,
    retry: false,
    meta: { silencioso: true },
  })

  const { data: conductores, isLoading: cargandoConductores } = useConductoresActivos({ enabled: recibeInspecciones })

  const deMantenimiento = useMemo(() => {
    if (!recibeInspecciones) return []
    const conNomenclatura = (sinFallas.data ?? []).map((fila) => ({
      ...fila,
      nomenclatura: nomenclaturas?.get(String(fila.viaje_id)) ?? "",
    }))
    return [...avisosSinFallas(conNomenclatura, new Date()), ...avisosSinInspeccion(sinInspeccion.data ?? [], conductores?.map((uno) => uno.nombre))]
  }, [recibeInspecciones, sinFallas.data, sinInspeccion.data, nomenclaturas, conductores])

  return useMemo(() => {
    const fuentes = [
      { id: "diesel", avisos: veDiesel ? (diesel.data ?? []) : [], cargados: veDiesel && diesel.isSuccess },
      { id: "safety", avisos: veSafety ? (safety.data ?? []) : [], cargados: veSafety && safety.isSuccess },
      {
        id: "documentos",
        avisos: veDocumentos ? (documentos.data ?? []) : [],
        cargados: veDocumentos && documentos.isSuccess,
      },
      {
        id: "mantenimiento",
        avisos: deMantenimiento,
        cargados: recibeInspecciones && !cargandoConductores && sinFallas.isSuccess && sinInspeccion.isSuccess,
      },
      {
        id: "programacion",
        avisos: veProgramacion ? (programacion.data ?? []) : [],
        cargados: veProgramacion && programacion.isSuccess,
      },
      { id: "despacho", avisos: veDespacho ? (despacho.data ?? []) : [], cargados: veDespacho && despacho.isSuccess },
      {
        id: "comentarios",
        avisos: veComentarios ? (comentarios.data ?? []) : [],
        cargados: veComentarios && comentarios.isSuccess,
      },
      {
        id: "sin-diesel",
        avisos: veSinDiesel ? (sinDiesel.data ?? []) : [],
        cargados: veSinDiesel && sinDiesel.isSuccess,
      },
      {
        id: "solicitudes-gastos",
        avisos: veSolicitudesGastos ? (solicitudesGastos.data ?? []) : [],
        cargados: veSolicitudesGastos && solicitudesGastos.isSuccess,
      },
      {
        id: "mis-solicitudes-gastos",
        avisos: veMisSolicitudesGastos ? (misSolicitudesGastos.data ?? []) : [],
        cargados: veMisSolicitudesGastos && misSolicitudesGastos.isSuccess,
      },
    ].map((fuente) => (enServidor[fuente.id] ? { id: fuente.id, avisos: enServidor[fuente.id], cargados: true } : fuente)).map((fuente) => ({
      ...fuente,
      avisos: fuente.avisos.filter((aviso) => categorias.has(aviso.categoria)),
    }))
    return { fuentes, avisos: fuentes.flatMap((fuente) => fuente.avisos) }
  }, [
    categorias,
    enServidor,
    veDiesel,
    diesel.data,
    diesel.isSuccess,
    veSafety,
    safety.data,
    safety.isSuccess,
    veDocumentos,
    documentos.data,
    documentos.isSuccess,
    deMantenimiento,
    recibeInspecciones,
    cargandoConductores,
    sinFallas.isSuccess,
    sinInspeccion.isSuccess,
    veProgramacion,
    programacion.data,
    programacion.isSuccess,
    veDespacho,
    despacho.data,
    despacho.isSuccess,
    veComentarios,
    comentarios.data,
    comentarios.isSuccess,
    veSinDiesel,
    sinDiesel.data,
    sinDiesel.isSuccess,
    veSolicitudesGastos,
    solicitudesGastos.data,
    solicitudesGastos.isSuccess,
    veMisSolicitudesGastos,
    misSolicitudesGastos.data,
    misSolicitudesGastos.isSuccess,
  ])
}
