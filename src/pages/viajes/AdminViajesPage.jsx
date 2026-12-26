import { useEffect, useMemo, useRef, useState } from "react"
import { PackageIcon } from "@phosphor-icons/react/dist/csr/Package"
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus"
import { Alert } from "../../shared/ui/piezas"
import { nuevaClaveEnvio } from "../../shared/lib/claveEnvio"
import { useValorRetrasado } from "../../shared/lib/useValorRetrasado"
import { useNavigate } from "react-router-dom"

import { ModalCajaExterna, useCrearCajaExterna } from "../../entities/trailer"
import { useCompanias, useCrearCompania } from "../../entities/company"
import {
  NUEVO_LAREDO,
  formularioDesdePrograma,
  posicionDeCamion,
  programacionEnBlanco,
  useEliminarProgramacion,
  useGuardarProgramacion,
  useProgramaciones,
  useTableroProgramacion,
  validarProgramacion,
} from "../../entities/schedule"
import { trazarRuta } from "../../entities/tracking"
import {
  ACCION_VIAJE,
  PESTANA_PROGRAMACION,
  PESTANA_PROXIMOS,
  filtrosActivos,
  pestanaDeReemplazo,
  cuerpoFinalizacion,
  pestanasPermitidas,
  registraStatusCaja,
  useAccionViaje,
  useViajes,
  useViajesFiltrosStore,
} from "../../entities/trip"
import { EVENTO_ENCUESTA, RESULTADO_ENCUESTA } from "../../entities/survey"
import { useEncuestaEvento } from "../../features/surveys"
import InspectionModal from "../../features/inspections/ui/InspeccionModal"
import RoadRepairModal from "../../features/inspections/ui/ReparacionModal"
import {
  FiltrosViajes,
  MapaRutaCamion,
  ModalProgramacion,
  ModalFinalizarViaje,
  ModalStatusCaja,
  TablaProgramaciones,
  TablaViajes,
} from "../../features/trips-admin"
import { useAuthStore } from "../../entities/session"
import { ENTIDAD_HISTORIAL, PERMISO_HISTORIAL } from "../../entities/audit"
import { HistorialDialog } from "../../features/historial"
import { AvisoCarga, notify, BotonActualizar, PageHeader } from "../../shared/ui"
import { Boton } from "../../shared/ui/controles/boton"
import { PestanasLinea } from "../../shared/ui/controles/pestanasLinea"
import { useActualizarPantalla } from "../../shared/api"
import { mensajeDeError } from '../../shared/api'

/**
 * Quiénes pueden abrir la edición sin restricciones.
 *
 * Es una lista de nombres, no un permiso: viene de antes de que existieran los
 * permisos por funcionalidad y sigue igual porque cambiarlo es una decisión de
 * negocio, no del refactor.
 *
 * @type {Set.<string>}
 */
const EDICION_ESPECIAL = new Set(["Blanca", "Angelica", "Israel", "Richard"])

/**
 * Quién ve la columna Admin de En ruta y Finalizados sin ser administrador.
 *
 * Solo la columna: reactivar, más editar si está en {@link EDICION_ESPECIAL} y
 * el resumen si tiene el permiso de facturación. No da lo demás de ser Admin.
 * Osvaldo, pedido por Emiliano el 2026-11-19.
 *
 * @type {Set.<string>}
 */
const COLUMNA_ADMIN = new Set(["Osvaldo"])

/**
 * Administrador de viajes: la pantalla central del módulo.
 *
 * Lista los viajes por etapa del ciclo —programados, próximos, en despacho, en
 * ruta y finalizados—, y desde aquí se avanza cada uno: dar salida, marcar casi
 * finalizado, finalizar, reactivar. Qué pestañas se ven depende de los permisos
 * de cada persona.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function AdminViajesPage() {
  const navigate = useNavigate()
  const { actualizar, actualizando } = useActualizarPantalla()
  const { userPermissions: permisos, user: usuario } = useAuthStore()
  const veHistorial = permisos?.[PERMISO_HISTORIAL] === true
  const [historialViaje, setHistorialViaje] = useState(null)

  const esAdmin =
    usuario?.tipo_usuario?.toLowerCase() === "admin" || usuario?.name === "Blanca"
  const puedeEdicionEspecial = EDICION_ESPECIAL.has(usuario?.name)
  const veColumnaAdmin = esAdmin || COLUMNA_ADMIN.has(usuario?.name)
  const puedeFacturar = esAdmin || permisos?.viajes_invoice_fields === true

  const {
    tabValue: pestana,
    page: pagina,
    rowsPerPage: porPagina,
    showFilters: filtrosAbiertos,
    set: setEstado,
    setFiltro,
    limpiarFiltros,
    ...resto
  } = useViajesFiltrosStore()

  const filtros = useMemo(
    () => ({
      filterTrip: resto.filterTrip,
      filterDriver: resto.filterDriver,
      filterTruck: resto.filterTruck,
      filterTrailer: resto.filterTrailer,
      filterCompany: resto.filterCompany,
      filterOrigin: resto.filterOrigin,
      filterDestination: resto.filterDestination,
      filterDirection: resto.filterDirection,
      filterCI: resto.filterCI,
    }),
    [
      resto.filterTrip,
      resto.filterDriver,
      resto.filterTruck,
      resto.filterTrailer,
      resto.filterCompany,
      resto.filterOrigin,
      resto.filterDestination,
      resto.filterDirection,
      resto.filterCI,
    ],
  )

  const permitidas = useMemo(() => pestanasPermitidas(permisos), [permisos])
  const enProgramacion = pestana === PESTANA_PROGRAMACION

  const [modalProgramacion, setModalProgramacion] = useState(false)
  const claveProgramacion = useRef("")
  const [programacionEnEdicion, setProgramacionEnEdicion] = useState(null)
  const [formularioPrograma, setFormularioPrograma] = useState(programacionEnBlanco)
  const [tipoCaja, setTipoCaja] = useState("interna")
  const [modalCajaExterna, setModalCajaExterna] = useState(false)
  const [viajeEnReparacion, setViajeEnReparacion] = useState(null)
  const [viajeEnInspeccion, setViajeEnInspeccion] = useState(null)
  const [viajeParaStatusCaja, setViajeParaStatusCaja] = useState(null)
  const [viajeAFinalizar, setViajeAFinalizar] = useState(null)

  const [rutaSeleccionada, setRutaSeleccionada] = useState(null)
  const [trazo, setTrazo] = useState(null)
  const [posicionCamion, setPosicionCamion] = useState(null)
  const [cargandoRuta, setCargandoRuta] = useState(false)
  const [errorRuta, setErrorRuta] = useState("")

  const filtrosPedidos = useValorRetrasado(filtros)
  const consulta = useMemo(
    () => ({ pestana, pagina, porPagina, filtros: filtrosPedidos, usuario }),
    [pestana, pagina, porPagina, filtrosPedidos, usuario],
  )

  const { data, isFetching, error, refetch } = useViajes(consulta, { habilitada: !enProgramacion })
  const accion = useAccionViaje()
  const { pedirEncuesta, dialogoEncuesta } = useEncuestaEvento()

  const tablero = useTableroProgramacion(enProgramacion)
  const programaciones = useProgramaciones(enProgramacion)
  const guardarPrograma = useGuardarProgramacion()
  const eliminarPrograma = useEliminarProgramacion()

  const companias = useCompanias()
  const crearCompania = useCrearCompania()
  const crearCajaExterna = useCrearCajaExterna()

  useEffect(() => {
    const reemplazo = pestanaDeReemplazo(permitidas, pestana)
    if (reemplazo !== null) setEstado({ tabValue: reemplazo })
  }, [permitidas, pestana, setEstado])

  useEffect(() => {
    if (enProgramacion) return
    setRutaSeleccionada(null)
    setTrazo(null)
    setPosicionCamion(null)
    setErrorRuta("")
  }, [enProgramacion])

  const opcionesCompania = useMemo(
    () => (companias.data ?? []).map((c) => ({ value: c.company_id, label: c.nombre_compania })),
    [companias.data],
  )

  const viajeParaModal = (viaje) =>
    viaje
      ? {
          trip_id: viaje.trip_id,
          formatted_trip: viaje.trip_number,
          operador: viaje.driver_nombre || "",
          truck_id: viaje.truck_id ? String(viaje.truck_id) : "",
        }
      : null

  const reparacionInicial = useMemo(() => viajeParaModal(viajeEnReparacion), [viajeEnReparacion])
  const inspeccionInicial = useMemo(() => viajeParaModal(viajeEnInspeccion), [viajeEnInspeccion])

  const ejecutar = async ({ accion: cual, tripId, extra, confirmacion, exito, nota = "" }) => {
    if (!tripId) return
    if (confirmacion && !(await notify.confirmar(confirmacion))) return

    try {
      const respuesta = await accion.mutateAsync({ accion: cual, tripId, extra })
      notify.exito(`${respuesta?.message || exito}${nota}`)
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const registrarStatusCaja = async (status) => {
    const { tripId, numero } = viajeParaStatusCaja

    try {
      await accion.mutateAsync({
        accion: ACCION_VIAJE.STATUS_CAJA,
        tripId,
        extra: { status },
      })
    } catch (fallo) {
      return notify.error(fallo)
    }

    setViajeParaStatusCaja(null)
    return marcarCasiFinalizado(tripId, numero)
  }

  const marcarCasiFinalizado = async (tripId, numero) => {
    if (!tripId) return
    const encuesta = await pedirEncuesta({
      evento: EVENTO_ENCUESTA.ALMOST_OVER_VIAJE,
      contextoId: tripId,
      titulo: `Después del viaje · #${numero}`,
      textoConfirmar: "Guardar y marcar Almost Over",
    })
    if (encuesta === RESULTADO_ENCUESTA.CANCELADA) return

    await ejecutar({
      accion: ACCION_VIAJE.CASI_FINALIZADO,
      tripId,
      confirmacion:
        encuesta === RESULTADO_ENCUESTA.GUARDADA
          ? null
          : {
              titulo: '¿Marcar el viaje como Almost Over?',
              mensaje: `Viaje #${numero}.`,
              peligroso: false,
              confirmar: "Marcar",
            },
      exito: "Viaje marcado como Almost Over.",
      nota: encuesta === RESULTADO_ENCUESTA.PENDIENTE ? " La encuesta Después del viaje quedó pendiente en Encuestas." : "",
    })
  }

  const finalizar = async (fechas) => {
    try {
      const respuesta = await accion.mutateAsync({
        accion: ACCION_VIAJE.FINALIZAR,
        tripId: viajeAFinalizar.tripId,
        extra: cuerpoFinalizacion(fechas),
      })
      setViajeAFinalizar(null)
      notify.exito(respuesta?.message || "Viaje finalizado.")
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const darSalida = async (tripId, numero) => {
    if (!tripId) return
    const encuesta = await pedirEncuesta({
      evento: EVENTO_ENCUESTA.SALIDA_VIAJE,
      contextoId: tripId,
      titulo: `Antes del viaje · #${numero}`,
      textoConfirmar: "Guardar y dar salida",
    })
    if (encuesta === RESULTADO_ENCUESTA.CANCELADA) return

    await ejecutar({
      accion: ACCION_VIAJE.DAR_SALIDA,
      tripId,
      confirmacion:
        encuesta === RESULTADO_ENCUESTA.GUARDADA
          ? null
          : {
              titulo: "¿Confirmar salida?",
              mensaje: `El viaje #${numero} cambiará a In Transit.`,
              peligroso: false,
              confirmar: "Dar salida",
            },
      exito: "Salida registrada.",
      nota: encuesta === RESULTADO_ENCUESTA.PENDIENTE ? " La encuesta Antes del viaje quedó pendiente en Encuestas." : "",
    })
  }

  const eliminarViaje = (tripId, numero) =>
    ejecutar({
      accion: ACCION_VIAJE.ELIMINAR,
      tripId,
      confirmacion: {
        titulo: "¿Eliminar viaje?",
        mensaje: `El viaje #${numero} se eliminará de forma permanente.`,
        confirmar: "Eliminar",
      },
      exito: "Viaje eliminado.",
    })

  const reactivar = async (tripId, numero) => {
    const enRuta = pestana === 2
    const tipo = enRuta
      ? (await notify.confirmar({
          titulo: "Reactivar viaje",
          mensaje: `El viaje #${numero} se reactivará para operadores.`,
          confirmar: "Operadores",
        }))
        ? "operadores"
        : null
      : await notify.elegir({
          titulo: "Reactivar viaje",
          mensaje: "Selecciona el tipo de reactivación",
          opciones: [
            { valor: "admin", texto: "Administrativos" },
            { valor: "operadores", texto: "Operadores" },
          ],
        })

    if (!tipo) return

    await ejecutar({
      accion: ACCION_VIAJE.REACTIVAR,
      tripId,
      extra: { type: tipo },
      exito: "Viaje reactivado.",
    })
  }

  const abrirModalPrograma = (programacion = null) => {
    if (programacion) {
      const formulario = formularioDesdePrograma(programacion)
      setFormularioPrograma(formulario)
      setTipoCaja(formulario.caja_id.startsWith("e_") ? "externa" : "interna")
      setProgramacionEnEdicion(programacion.id)
    } else {
      setFormularioPrograma(programacionEnBlanco())
      setTipoCaja("interna")
      setProgramacionEnEdicion(null)
    }
    claveProgramacion.current = nuevaClaveEnvio()
    setModalProgramacion(true)
  }

  const cerrarModalPrograma = () => {
    setModalProgramacion(false)
    setFormularioPrograma(programacionEnBlanco())
    setTipoCaja("interna")
    setProgramacionEnEdicion(null)
  }

  const guardarProgramacion = async () => {
    const falta = validarProgramacion(formularioPrograma)
    if (falta) return notify.aviso(falta, "Campos obligatorios")

    try {
      const respuesta = await guardarPrograma.mutateAsync({
        formulario: formularioPrograma,
        id: programacionEnEdicion,
        claveEnvio: claveProgramacion.current,
      })
      await notify.exito(respuesta?.message || "Programación guardada.")
      cerrarModalPrograma()
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const borrarProgramacion = async (id) => {
    const confirmado = await notify.confirmar({
      titulo: "¿Eliminar viaje programado?",
      mensaje: "Esta acción no se puede deshacer.",
      confirmar: "Eliminar",
    })
    if (!confirmado) return

    try {
      await eliminarPrograma.mutateAsync(id)
      if (rutaSeleccionada === id) setRutaSeleccionada(null)
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const seleccionarRuta = async (programacion) => {
    if (rutaSeleccionada === programacion.id) {
      setRutaSeleccionada(null)
      setTrazo(null)
      setPosicionCamion(null)
      setErrorRuta("")
      return
    }

    const posicion = posicionDeCamion(programacion)
    if (!posicion) {
      return notify.aviso("Este camión no tiene una ubicación registrada.", "Sin ubicación")
    }

    setRutaSeleccionada(programacion.id)
    setPosicionCamion(posicion)
    setTrazo(null)
    setErrorRuta("")
    setCargandoRuta(true)

    try {
      const { coordenadas } = await trazarRuta({ desde: posicion, hasta: NUEVO_LAREDO })
      setTrazo(coordenadas)
    } catch (fallo) {
      setErrorRuta(mensajeDeError(fallo, "No se pudo calcular la ruta."))
    } finally {
      setCargandoRuta(false)
    }
  }

  const crearCompaniaDesdeSelector = async (nombre) => {
    try {
      const creada = await crearCompania.mutateAsync(nombre)
      setFormularioPrograma((previo) => ({ ...previo, company_id: creada.company_id }))
      notify.exito(`Creado: ${creada.nombre_compania}`)
      return { value: creada.company_id, label: creada.nombre_compania }
    } catch (fallo) {
      notify.error(fallo)
      return undefined
    }
  }

  const guardarCajaExterna = async (datos) => {
    try {
      const caja = await crearCajaExterna.mutateAsync(datos)
      setTipoCaja("externa")
      setFormularioPrograma((previo) => ({ ...previo, caja_id: `e_${caja.caja_externa_id}` }))
      setModalCajaExterna(false)
      notify.exito("Caja externa registrada.")
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  if (permitidas.length === 0) {
    return (
      <div>
        <PageHeader titulo="Administrador de viajes" />
        <Alert severity="warning">No tienes permiso para ver esta sección.</Alert>
      </div>
    )
  }

  const programacionSeleccionada = (programaciones.data ?? []).find(
    (p) => p.id === rutaSeleccionada,
  )

  return (
    <div>
      <PageHeader
        titulo="Administrador de viajes"
        acciones={
          <>
            <BotonActualizar onActualizar={actualizar} actualizando={actualizando} />
            <Boton variant="contorno" onClick={() => navigate("/estatus-cajas")}>
              <PackageIcon />Estatus de cajas
            </Boton>
            {(esAdmin || permisos?.viajes_crear) && (
              <Boton onClick={() => navigate("/CrearViaje")}>
                <PlusIcon weight="bold" />Crear nuevo viaje
              </Boton>
            )}
          </>
        }
      />

      <PestanasLinea
        etiqueta="Etapas de los viajes"
        className="mb-4"
        valor={pestana}
        onCambio={(valor) => setEstado({ tabValue: valor, page: 0 })}
        opciones={permitidas.map((tab) => ({ id: tab.id, label: tab.etiqueta }))}
      />

      {enProgramacion ? (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-fg-muted">
              {programaciones.isLoading
                ? "Cargando programaciones…"
                : `${programaciones.data?.length ?? 0} viaje${
                    programaciones.data?.length === 1 ? "" : "s"
                  } programado${programaciones.data?.length === 1 ? "" : "s"}`}
            </p>
            <Boton onClick={() => abrirModalPrograma()}>
              <PlusIcon weight="bold" />Programar viaje
            </Boton>
          </div>

          <AvisoCarga
            error={programaciones.error}
            que="los viajes programados"
            hayDatos={Boolean(programaciones.data?.length)}
            onReintentar={programaciones.refetch}
          />
          <TablaProgramaciones
            programaciones={programaciones.data}
            cargando={programaciones.isLoading}
            seleccionada={rutaSeleccionada}
            onSeleccionar={seleccionarRuta}
            onAprobar={(programacion) =>
              navigate("/CrearViaje", { state: { presetTrip: programacion } })
            }
            onEditar={abrirModalPrograma}
            onEliminar={borrarProgramacion}
          />

          {rutaSeleccionada && (
            <MapaRutaCamion
              unidad={programacionSeleccionada?.truck_unidad}
              posicionCamion={posicionCamion}
              trazo={trazo}
              cargando={cargandoRuta}
              error={errorRuta}
            />
          )}
        </div>
      ) : (
        <>
          <FiltrosViajes
            filtros={filtros}
            onFiltroChange={(campo, valor) => setFiltro({ [campo]: valor })}
            onLimpiar={limpiarFiltros}
            abiertos={filtrosAbiertos}
            onAlternar={() => setEstado({ showFilters: !filtrosAbiertos })}
            activos={filtrosActivos(filtros)}
            puedeVerCi={puedeFacturar}
          />

          <AvisoCarga error={error} que="los viajes" hayDatos={Boolean(data?.viajes?.length)} onReintentar={refetch} />

          <TablaViajes
            viajes={data?.viajes}
            total={data?.total ?? 0}
            cargando={isFetching}
            fallo={Boolean(error) && !data?.viajes?.length}
            vista={{
              conDocumentos: pestana === PESTANA_PROXIMOS || pestana === 1,
              proximos: pestana === PESTANA_PROXIMOS,
              despacho: pestana === 1,
              enRuta: pestana === 2,
              finalizados: pestana === 3,
              esAdmin: veColumnaAdmin,
              puedeEdicionEspecial,
              puedeFacturar,
              filtrando: filtrosActivos(filtros) > 0,
            }}
            onLimpiarFiltros={limpiarFiltros}
            paginacion={{
              pagina,
              porPagina,
              onPaginaChange: (nueva) => setEstado({ page: nueva }),
              onPorPaginaChange: (nuevo) => setEstado({ rowsPerPage: nuevo, page: 0 }),
            }}
            acciones={{
              onEdit: (tripId) =>
                navigate(
                  pestana === PESTANA_PROXIMOS
                    ? `/edit-trip-upcoming/${tripId}`
                    : `/edit-trip/${tripId}`,
                ),
              onSummary: (tripId) => navigate(`/ResumenTrip/${tripId}`),
              onSpecialEdit: (tripId) => navigate(`/edit-trip-complete/${tripId}`),
              onDelete: eliminarViaje,
              onAlmostOver: (viaje) =>
                registraStatusCaja(viaje)
                  ? setViajeParaStatusCaja({
                      tripId: viaje.trip_id,
                      numero: viaje.trip_number,
                      pais: viaje.country_code,
                    })
                  : marcarCasiFinalizado(viaje.trip_id, viaje.trip_number),
              onFinalize: (tripId, numero) => setViajeAFinalizar({ tripId, numero }),
              onReactivate: reactivar,
              onSalida: darSalida,
              onOpenRoadRepair: setViajeEnReparacion,
              onOpenInspection: setViajeEnInspeccion,
              onHistorial: veHistorial ? setHistorialViaje : undefined,
            }}
          />
        </>
      )}

      <ModalProgramacion
        abierto={modalProgramacion}
        onCerrar={cerrarModalPrograma}
        editando={programacionEnEdicion !== null}
        formulario={formularioPrograma}
        onCampoChange={(campo, valor) =>
          setFormularioPrograma((previo) => ({ ...previo, [campo]: valor }))
        }
        tipoCaja={tipoCaja}
        onTipoCajaChange={(nuevo) => {
          setTipoCaja(nuevo)
          setFormularioPrograma((previo) => ({ ...previo, caja_id: "" }))
        }}
        tablero={tablero.data}
        cargandoTablero={tablero.isLoading}
        opcionesCompania={opcionesCompania}
        cargandoCompanias={companias.isLoading || crearCompania.isPending}
        onCrearCompania={crearCompaniaDesdeSelector}
        onNuevaCajaExterna={() => setModalCajaExterna(true)}
        onGuardar={guardarProgramacion}
        guardando={guardarPrograma.isPending}
      />

      <ModalCajaExterna
        isOpen={modalCajaExterna}
        onClose={() => setModalCajaExterna(false)}
        onSave={guardarCajaExterna}
      />

      <RoadRepairModal
        open={Boolean(viajeEnReparacion)}
        onClose={() => setViajeEnReparacion(null)}
        onSuccess={() => setViajeEnReparacion(null)}
        initialTrip={reparacionInicial}
      />

      <InspectionModal
        open={Boolean(viajeEnInspeccion)}
        onClose={() => setViajeEnInspeccion(null)}
        onSuccess={() => setViajeEnInspeccion(null)}
        initialTrip={inspeccionInicial}
      />

      <ModalFinalizarViaje
        abierto={Boolean(viajeAFinalizar)}
        numeroViaje={viajeAFinalizar?.numero}
        guardando={accion.isPending}
        onCancelar={() => setViajeAFinalizar(null)}
        onConfirmar={finalizar}
      />

      <HistorialDialog
        entidad={historialViaje ? ENTIDAD_HISTORIAL.VIAJE : null}
        id={historialViaje?.trip_id}
        titulo={`Viaje ${historialViaje?.trip_number || ""}`.trim()}
        onClose={() => setHistorialViaje(null)}
      />

      <ModalStatusCaja
        abierto={Boolean(viajeParaStatusCaja)}
        numeroViaje={viajeParaStatusCaja?.numero}
        pais={viajeParaStatusCaja?.pais}
        guardando={accion.isPending}
        onCancelar={() => setViajeParaStatusCaja(null)}
        onConfirmar={registrarStatusCaja}
      />

      {dialogoEncuesta}
    </div>
  )
}
