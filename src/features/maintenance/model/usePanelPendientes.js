import { useMemo, useRef, useState } from "react"
import {
  UNIDAD,
  agruparPorUnidad,
  reparacionesVigentes,
  useActualizarPendiente,
  useCrearPendiente,
  useDescartarPendientes,
  useNomenclaturas,
  usePendientes,
} from "../../../entities/maintenance-point"
import { useSesion } from "../../../shared/auth"
import { notify, usePaginacion } from "../../../shared/ui"
import { SIN_FILTROS_PENDIENTE, filtrarPendientes, hayFiltros as tieneFiltros } from "./filtros"
import { nuevaClaveEnvio } from "../../../shared/lib/claveEnvio"
import { contar } from "../../../shared/lib/plural"
import { usePalomita } from "../../../shared/ui/usePalomita"

/**
 * El estado y las acciones de las reparaciones pendientes.
 *
 * La paginación cuenta **unidades**, no reparaciones: cada renglón es un camión
 * con todo lo que se le debe junto, y partir una unidad entre dos páginas haría
 * que alguien levante una orden sin ver el resto.
 *
 * @returns {object} Lo que la pantalla necesita pintar y disparar.
 */
export function usePanelPendientes() {
  const { usuario } = useSesion()

  const [lado, setLado] = useState(UNIDAD.CAMION)
  const [elegidos, setElegidos] = useState([])
  const [filtros, setFiltros] = useState(SIN_FILTROS_PENDIENTE)
  const [apertura, setApertura] = useState(null)
  const [altaAbierta, setAltaAbierta] = useState(false)
  const claveEnvio = useRef("")
  const [enEdicion, setEnEdicion] = useState(null)

  const consulta = usePendientes(lado)
  const { data: nomenclaturas } = useNomenclaturas()
  const descartarMutacion = useDescartarPendientes()
  const levantar = useCrearPendiente()
  const corregir = useActualizarPendiente()
  const [confirmando, confirmar] = usePalomita()

  const conNomenclatura = useMemo(
    () =>
      (consulta.data ?? []).map((reparacion) => ({
        ...reparacion,
        nomenclatura: (reparacion.viaje_id && nomenclaturas?.get(String(reparacion.viaje_id))) || "",
      })),
    [consulta.data, nomenclaturas],
  )

  const filtrados = useMemo(
    () => filtrarPendientes(conNomenclatura, filtros, lado),
    [conNomenclatura, filtros, lado],
  )

  const unidades = useMemo(() => agruparPorUnidad(filtrados, lado), [filtrados, lado])
  const paginacion = usePaginacion(unidades, { porPagina: 25 })

  const elegidosDe = (unidad) => unidad.reparaciones.filter((r) => elegidos.includes(r.id))

  const alternar = (id) =>
    setElegidos((previos) =>
      previos.includes(id) ? previos.filter((otro) => otro !== id) : [...previos, id],
    )

  const alternarUnidad = (unidad, encender) => {
    const ids = reparacionesVigentes(unidad.reparaciones).map((r) => r.id)
    setElegidos((previos) =>
      encender ? [...new Set([...previos, ...ids])] : previos.filter((id) => !ids.includes(id)),
    )
  }

  const cambiarFiltro = (campo, valor) => {
    setFiltros((previos) => ({ ...previos, [campo]: valor }))
    paginacion.irAPagina(0)
  }

  const descartar = async (unidad) => {
    const seleccion = elegidosDe(unidad)

    const confirmado = await notify.confirmar({
      titulo: `¿Descartar ${contar(seleccion.length, "reparación", "reparaciones")}?`,
      mensaje: "Quedarán como descartadas y no podrán agregarse a una orden.",
      confirmar: "Descartar",
    })
    if (!confirmado) return

    try {
      await descartarMutacion.mutateAsync({
        ids: seleccion.map((reparacion) => reparacion.id),
        usuarioId: usuario?.id,
      })
      setElegidos([])
    } catch (error) {
      notify.error(error)
    }
  }

  const guardarManual = async (datos) => {
    try {
      await levantar.mutateAsync({ ...datos, usuarioId: usuario?.id, claveEnvio: claveEnvio.current })
      await confirmar()
      setAltaAbierta(false)
      setLado(datos.unidadTipo)
    } catch (error) {
      notify.error(error)
    }
  }

  const guardarDatos = async (datos) => {
    try {
      await corregir.mutateAsync({ ...datos, usuarioId: usuario?.id })
      await confirmar()
      setEnEdicion(null)
    } catch (error) {
      notify.error(error)
    }
  }

  return {
    lado,
    cambiarLado: (valor) => {
      setLado(valor)
      setElegidos([])
      paginacion.irAPagina(0)
    },
    filtros,
    cambiarFiltro,
    limpiarFiltros: () => {
      setFiltros(SIN_FILTROS_PENDIENTE)
      paginacion.irAPagina(0)
    },
    hayFiltros: tieneFiltros(filtros),
    consulta,
    totalFiltrado: reparacionesVigentes(filtrados).length,
    totalUnidades: unidades.length,
    paginacion,
    elegidos,
    elegidosDe,
    alternar,
    alternarUnidad,
    descartar,
    apertura,
    abrirOrden: (unidad) =>
      setApertura({
        lado,
        unidadId: unidad.unidadId,
        etiquetaUnidad: unidad.etiqueta,
        pendientes: elegidosDe(unidad),
      }),
    cerrarOrden: () => setApertura(null),
    ordenCreada: (idOrden, gastos) => {
      setApertura(null)
      setElegidos([])
      notify.exito(
        gastos > 0
          ? `Se levantó la orden #${idOrden} y su gasto quedó en el Administrador de gastos.`
          : `Se levantó la orden #${idOrden}.`,
        "Orden creada",
      )
    },
    altaAbierta,
    abrirAlta: () => {
      claveEnvio.current = nuevaClaveEnvio()
      setAltaAbierta(true)
    },
    cerrarAlta: () => setAltaAbierta(false),
    guardarManual,
    enEdicion,
    abrirEdicion: (reparacion) => setEnEdicion(reparacion),
    cerrarEdicion: () => setEnEdicion(null),
    guardarDatos,
    guardando: descartarMutacion.isPending || levantar.isPending || corregir.isPending || confirmando,
  }
}
