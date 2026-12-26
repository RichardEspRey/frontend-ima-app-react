import { useMemo, useRef, useState } from "react"
import { Box, Button, Paper, Stack } from "../../../shared/ui/piezas"
import {
  Add as AddIcon,
  Settings as SettingsIcon,
  ViewColumn as ViewColumnIcon,
} from "../../../shared/ui/iconos"

import {
  ESTADO_CONDUCTOR,
  descriptorDe,
  estadoConductor,
  filtrarUnidades,
  requisitosVisibles,
  unidadEnBlanco,
  useCambiarVisibilidadColumna,
  useCrearRequisito,
  useDarDeBaja,
  useEliminarRequisito,
  useEliminarUnidad,
  useGuardarUnidad,
  useUnidades,
  validarUnidad,
} from "../../../entities/unit"
import { indicePorSujeto, useCalificaciones } from "../../../entities/survey"
import { useSesion } from "../../../shared/auth"
import { nuevaClaveEnvio } from "../../../shared/lib/claveEnvio"
import { AvisoCarga, CampoBusqueda, PageHeader, notify, PantallaEsqueleto, Pestanas } from "../../../shared/ui"
import { ModalBaja } from "./ModalBaja"
import { ModalColumnas } from "./ModalColumnas"
import { ModalRequisitos } from "./ModalRequisitos"
import { ModalUnidad } from "./ModalUnidad"
import { TablaUnidades } from "./TablaUnidades"
import { COLOR } from "../../../shared/ui/tokens"

const REQUISITO_EN_BLANCO = { label: "", categoria: "USA", tipo: "file", tiene_vencimiento: true }
const BAJA_EN_BLANCO = { motivo: "", fecha: "", observaciones: "" }

const VACIO = []

/**
 * El administrador de un tipo de unidad: lista, expediente y configuración.
 *
 * Es la misma pantalla para camiones, cajas y conductores. Lo que cambia entre
 * las tres lo dice el descriptor del tipo, no una copia del archivo.
 *
 * @param {object} props Propiedades del componente.
 * @param {string} props.tipo Un valor de `TIPO_UNIDAD`.
 * @param {Function} [props.onVerCalificacion] Abre el detalle de la calificación de una unidad (conductores).
 * @param {Function} [props.onHistorial] Abre el historial de un conductor; sin él no se ofrece.
 * @returns {object} La pantalla renderizada.
 */
export function AdminUnidades({ tipo, onVerCalificacion, onHistorial }) {
  const descriptor = descriptorDe(tipo)
  const { esTotal: esAdministrador } = useSesion()

  const [busqueda, setBusqueda] = useState({})
  const [pestana, setPestana] = useState(0)
  const [ocultasLocales, setOcultasLocales] = useState([])

  const [unidadEnEdicion, setUnidadEnEdicion] = useState(null)
  const [archivos, setArchivos] = useState({})
  const [requisitoNuevo, setRequisitoNuevo] = useState(REQUISITO_EN_BLANCO)
  const [conductorEnBaja, setConductorEnBaja] = useState(null)
  const [datosBaja, setDatosBaja] = useState(BAJA_EN_BLANCO)
  const [modalRequisitos, setModalRequisitos] = useState(false)
  const [modalColumnas, setModalColumnas] = useState(false)

  const { data, isLoading, error, refetch } = useUnidades(tipo)
  const conCalificacion = descriptor.columnas.some((columna) => columna.tipo === "calificacion")
  const calificacionesConsulta = useCalificaciones("conductor", { habilitada: conCalificacion })
  const calificaciones = useMemo(
    () => indicePorSujeto(calificacionesConsulta.data ?? []),
    [calificacionesConsulta.data],
  )
  const requisitos = data?.requisitos ?? VACIO
  const unidades = data?.unidades ?? VACIO

  const guardar = useGuardarUnidad(tipo)
  const claveEnvio = useRef("")
  const eliminar = useEliminarUnidad(tipo)
  const baja = useDarDeBaja(tipo)
  const crearRequisito = useCrearRequisito(tipo)
  const eliminarRequisito = useEliminarRequisito(tipo)
  const cambiarColumna = useCambiarVisibilidadColumna(tipo)

  const porEstado = useMemo(() => {
    if (!descriptor.conBaja) return unidades
    const buscado = pestana === 0 ? ESTADO_CONDUCTOR.ACTIVO : ESTADO_CONDUCTOR.BAJA
    return unidades.filter((unidad) => estadoConductor(unidad) === buscado)
  }, [descriptor.conBaja, unidades, pestana])

  const visibles = useMemo(
    () => filtrarUnidades(porEstado, descriptor.busquedas, busqueda),
    [porEstado, descriptor.busquedas, busqueda],
  )

  const columnas = useMemo(
    () => requisitosVisibles(requisitos, ocultasLocales),
    [requisitos, ocultasLocales],
  )

  const activos = unidades.filter((u) => estadoConductor(u) === ESTADO_CONDUCTOR.ACTIVO).length
  const bajas = unidades.length - activos

  const abrirEditor = (unidad = null) => {
    claveEnvio.current = nuevaClaveEnvio()
    setUnidadEnEdicion(unidad ? { ...unidad } : unidadEnBlanco(tipo))
    setArchivos({})
  }

  const guardarUnidad = async () => {
    const falta = validarUnidad(tipo, unidadEnEdicion)
    if (falta) return notify.aviso(falta)

    try {
      await guardar.mutateAsync({
        unidad: unidadEnEdicion,
        requisitos,
        archivos,
        claveEnvio: claveEnvio.current,
      })
      setUnidadEnEdicion(null)
      setArchivos({})
      notify.exito(`${descriptor.etiquetas.singular} guardado.`)
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const eliminarUnidad = async (id) => {
    const confirmado = await notify.confirmar({
      titulo: descriptor.etiquetas.confirmarBorrado,
      mensaje: "Esta acción no se puede deshacer.",
      confirmar: "Eliminar",
    })
    if (!confirmado) return

    try {
      await eliminar.mutateAsync({ id })
      notify.exito(`${descriptor.etiquetas.singular} eliminado.`)
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const confirmarBaja = async () => {
    if (!datosBaja.motivo || !datosBaja.fecha) {
      return notify.aviso("El motivo y la fecha son obligatorios.", "Campos obligatorios")
    }

    try {
      await baja.mutateAsync({ id: conductorEnBaja[descriptor.campoId], ...datosBaja })
      setConductorEnBaja(null)
      setDatosBaja(BAJA_EN_BLANCO)
      notify.exito("Conductor dado de baja.")
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const agregarRequisito = async () => {
    if (!requisitoNuevo.label) return notify.aviso("Asigna un nombre al requisito.")

    try {
      await crearRequisito.mutateAsync({ requisito: requisitoNuevo })
      setRequisitoNuevo(REQUISITO_EN_BLANCO)
      notify.exito("Requisito creado.")
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const quitarRequisito = async (requisito) => {
    const confirmado = await notify.confirmar({
      titulo: `¿Eliminar "${requisito.label}"?`,
      mensaje: "Dejará de solicitarse. Los documentos cargados se conservan.",
      confirmar: "Eliminar",
    })
    if (!confirmado) return

    try {
      await eliminarRequisito.mutateAsync({ keyName: requisito.key_name })
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  const alternarColumna = async (requisito) => {
    if (!descriptor.columnasPersistidas) {
      setOcultasLocales((previas) =>
        previas.includes(requisito.key_name)
          ? previas.filter((clave) => clave !== requisito.key_name)
          : [...previas, requisito.key_name],
      )
      return
    }

    try {
      await cambiarColumna.mutateAsync({
        keyName: requisito.key_name,
        oculto: !Number(requisito.oculto_en_tabla),
      })
    } catch (fallo) {
      notify.error(fallo)
    }
  }

  if (isLoading) {
    return (
      <Box>
        <PantallaEsqueleto columnas={6} />
      </Box>
    )
  }

  return (
    <Box>
      <PageHeader
        titulo={descriptor.etiquetas.titulo}
        descripcion={descriptor.etiquetas.descripcion}
        acciones={
          <>
            {esAdministrador && (
              <>
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<ViewColumnIcon />}
                  onClick={() => setModalColumnas(true)}
                >
                  Columnas
                </Button>
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<SettingsIcon />}
                  onClick={() => setModalRequisitos(true)}
                >
                  Requisitos
                </Button>
              </>
            )}
            <Button
              variant="contained"
              disableElevation
              startIcon={<AddIcon />}
              onClick={() => abrirEditor(null)}
              sx={{ bgcolor: COLOR.ACCION, "&:hover": { bgcolor: COLOR.ACCION_HOVER } }}
            >
              {descriptor.etiquetas.alta}
            </Button>
          </>
        }
      />

      <Paper
        elevation={0}
        sx={{ mb: 3, border: `1px solid ${COLOR.BORDE}`, borderRadius: 3, overflow: "hidden" }}
      >
        {descriptor.conBaja && (
          <Box sx={{ borderBottom: 1, borderColor: "divider", bgcolor: "var(--surface)" }}>
            <Pestanas
              valor={pestana}
              onChange={setPestana}
              pestanas={[
                { etiqueta: `Activos (${activos})` },
                { etiqueta: `Bajas (${bajas})` },
              ]}
            />
          </Box>
        )}

        <Stack direction="row" spacing={2} sx={{ p: 2, flexWrap: "wrap" }}>
          {descriptor.busquedas.map((buscador) => (
            <CampoBusqueda
              key={buscador.clave}
              etiqueta={buscador.etiqueta}
              valor={busqueda[buscador.clave] ?? ""}
              onCambio={(texto) => setBusqueda({ ...busqueda, [buscador.clave]: texto })}
            />
          ))}
        </Stack>
      </Paper>

      <AvisoCarga
        error={error}
        que={descriptor.etiquetas.conArticulo}
        hayDatos={Boolean(data?.unidades?.length)}
        onReintentar={refetch}
      />

      <TablaUnidades
        fallo={Boolean(error) && !data?.unidades?.length}
        descriptor={descriptor}
        unidades={visibles}
        requisitos={columnas}
        onEditar={abrirEditor}
        onEliminar={eliminarUnidad}
        calificaciones={calificaciones}
        onVerCalificacion={onVerCalificacion}
        onHistorial={onHistorial}
        onDarDeBaja={(conductor) => {
          setConductorEnBaja(conductor)
          setDatosBaja(BAJA_EN_BLANCO)
        }}
      />

      <ModalColumnas
        abierto={modalColumnas}
        onCerrar={() => setModalColumnas(false)}
        descriptor={descriptor}
        requisitos={requisitos}
        ocultasLocales={ocultasLocales}
        onAlternar={alternarColumna}
      />

      <ModalRequisitos
        abierto={modalRequisitos}
        onCerrar={() => setModalRequisitos(false)}
        descriptor={descriptor}
        requisitos={requisitos}
        nuevo={requisitoNuevo}
        onNuevoChange={setRequisitoNuevo}
        onCrear={agregarRequisito}
        onEliminar={quitarRequisito}
        guardando={crearRequisito.isPending}
      />

      {unidadEnEdicion && (
        <ModalUnidad
          abierto
          onCerrar={() => setUnidadEnEdicion(null)}
          descriptor={descriptor}
          requisitos={requisitos}
          unidad={unidadEnEdicion}
          onUnidadChange={setUnidadEnEdicion}
          archivos={archivos}
          onArchivosChange={setArchivos}
          onGuardar={guardarUnidad}
          guardando={guardar.isPending}
        />
      )}

      {conductorEnBaja && (
        <ModalBaja
          abierto
          onCerrar={() => setConductorEnBaja(null)}
          conductor={conductorEnBaja}
          datos={datosBaja}
          onDatosChange={setDatosBaja}
          onConfirmar={confirmarBaja}
          guardando={baja.isPending}
        />
      )}
    </Box>
  )
}
