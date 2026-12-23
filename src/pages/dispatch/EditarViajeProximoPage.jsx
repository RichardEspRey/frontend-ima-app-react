import { useCallback, useEffect, useMemo, useState } from "react"
import { Alert, Button, Container, Paper, Stack, Typography } from "../../shared/ui/piezas"
import { useNavigate, useParams } from "react-router-dom"
import { format } from "date-fns"
import { ArrowBack as ArrowBackIcon } from "../../shared/ui/iconos"

import { useCompanias } from "../../entities/company"
import { useConductoresActivos } from "../../entities/driver"
import { useCajasActivas, useCajasExternasActivas } from "../../entities/trailer"
import { useCamionesActivos } from "../../entities/truck"
import { useBodegas } from "../../entities/warehouse"
import {
  PAIS,
  anioDosDigitos,
  paisOpuesto as calcularPaisOpuesto,
  siguienteMovimiento,
  useViajesTransnacionales,
  valorViajeTransnacional,
} from "../../entities/dispatch"
import {
  crearNombrador,
  guardarInvoices,
  resumenConservados,
  useGuardarViajeUpcoming,
  useRevisarChoques,
  useViajeUpcoming,
  viajeAFormulario,
} from "../../entities/trip"
import { FormulariosViaje, PanelConfiguracionViaje } from "../../features/dispatch"
import { GastoDtopsPendiente, useGastoDtopsPendiente } from "../../features/gasto-dtops"
import { useGuardadoUnico } from "../../shared/lib/candado"
import { PageHeader, notify, PantallaEsqueleto } from "../../shared/ui"
import { COLOR } from "../../shared/ui/tokens"
import { mensajeDeError } from '../../shared/api'

const DATOS_VIAJE_VACIOS = {
  trip_number: "",
  driver_id: "",
  driver_id_second: "",
  driver_nombre: "",
  driver_second_nombre: "",
  truck_id: "",
  truck_unidad: "",
  caja_id: "",
  caja_no_caja: "",
  caja_externa_id: "",
  caja_externa_no_caja: "",
  return_date: null,
  status: "",
  country_code: "",
}

const CAMPOS_CON_FORMATO_PROPIO = ["status", "trip_number", "return_date"]

/**
 * Una fecha en el formato que espera la API, o `null` si no hay fecha.
 *
 * @param {(Date|null)} fecha La fecha a convertir.
 * @returns {(string|null)} La fecha como `yyyy-MM-dd`.
 */
const fechaApi = (fecha) => (fecha ? format(fecha, "yyyy-MM-dd") : null)

/**
 * Edición de un viaje ya creado que aún no sale (Up Coming).
 *
 * Carga el viaje con sus etapas, documentos y paradas, y guarda todo junto: los
 * campos del viaje, las etapas como JSON, los archivos nuevos y las etapas que
 * el usuario quitó. Las facturas se guardan aparte porque viven en otro
 * endpoint; que fallen no invalida lo demás, así que solo se avisa.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function EditarViajeProximoPage() {
  const { tripId } = useParams()
  const navigate = useNavigate()

  const [pais, setPais] = useState("")
  const [anio, setAnio] = useState(new Date().getFullYear())
  const [numeroViaje, setNumeroViaje] = useState("")
  const [esTransnacional, setEsTransnacional] = useState(false)
  const [esContinuacion, setEsContinuacion] = useState(false)
  const [cruce, setCruce] = useState("")
  const [movimiento, setMovimiento] = useState("")
  const gastoDtops = useGastoDtopsPendiente()
  const [pestana, setPestana] = useState(0)
  const [versionFormulario, setVersionFormulario] = useState(1)
  const [datosViaje, setDatosViaje] = useState(DATOS_VIAJE_VACIOS)
  const [etapas, setEtapas] = useState([])

  const anioApi = anioDosDigitos(anio)
  const paisOpuesto = pais ? calcularPaisOpuesto(pais) : ""

  const { data: viaje, isLoading, error } = useViajeUpcoming(tripId)
  const { data: viajesTransnacionales = [] } = useViajesTransnacionales(
    esTransnacional && esContinuacion ? paisOpuesto : "",
    anioApi,
  )
  const guardarViaje = useGuardarViajeUpcoming()

  const conductores = useConductoresActivos()
  const camiones = useCamionesActivos()
  const cajas = useCajasActivas()
  const cajasExternas = useCajasExternasActivas()
  const companias = useCompanias()
  const bodegas = useBodegas()
  const opciones = useMemo(
    () => ({
      drivers: (conductores.data ?? []).map((d) => ({ value: d.driver_id, label: d.nombre })),
      trucks: (camiones.data ?? []).map((t) => ({ value: t.truck_id, label: t.unidad })),
      trailers: (cajas.data ?? []).map((c) => ({ value: c.caja_id, label: c.no_caja })),
      externalTrailers: (cajasExternas.data ?? []).map((c) => ({ value: c.caja_externa_id, label: c.no_caja })),
      companies: (companias.data ?? []).map((c) => ({ value: c.company_id, label: c.nombre_compania })),
      warehouses: (bodegas.data ?? []).map((w) => ({ value: w.warehouse_id, label: w.nombre_almacen })),
    }),
    [conductores.data, camiones.data, cajas.data, cajasExternas.data, companias.data, bodegas.data],
  )

  const { guardando, conCandado } = useGuardadoUnico()
  const { revisar, dialogo } = useRevisarChoques()

  useEffect(() => {
    if (!viaje?.trip) return
    const { trip } = viaje

    setPais(trip.country_code || "")
    setAnio(trip.trip_year ? 2000 + Number(trip.trip_year) : new Date().getFullYear())
    setNumeroViaje(trip.trip_number || "")
    setEsTransnacional(String(trip.is_transnational) === "1")
    setEsContinuacion(Boolean(trip.transnational_number))
    setCruce(trip.transnational_number || "")
    setMovimiento(trip.movement_number || "")
    if ((trip.country_code || "") === PAIS.MEXICO) setPestana(0)

    const formulario = viajeAFormulario(viaje)
    setDatosViaje(formulario.datos)

    setEtapas(formulario.etapas)
  }, [viaje])

  useEffect(() => {
    if (error) notify.error(error)
  }, [error])

  useEffect(() => {
    if (pais === PAIS.MEXICO) setPestana(0)
  }, [pais])

  const guardarCambios = useCallback(async () => {
    try {
      const revision = await revisar({
        tripId,
        base: viaje,
        datos: datosViaje,
        etapas,
        nombrar: crearNombrador(opciones),
        estadoImpide: (ahora, antes) => ahora !== antes,
      })
      if (!revision) return
      const { datos, etapas: etapasFinales, eliminadas, conservados } = revision

      const escalares = Object.fromEntries(
        Object.entries(datos)
          .filter(([campo]) => !CAMPOS_CON_FORMATO_PROPIO.includes(campo))
          .map(([campo, valor]) => [campo, valor ?? ""]),
      )

      const respuesta = await guardarViaje.mutateAsync({
        tripId,
        datosViaje: {
          ...escalares,
          trip_number: datos.trip_number || "",
          return_date: datos.return_date ? format(datos.return_date, "yyyy-MM-dd") : "",
        },
        etapas: etapasFinales,
        eliminadas,
        formatearFecha: fechaApi,
      })

      let invoicesGuardados = true
      try {
        await guardarInvoices({ tripId, etapas: etapasFinales })
      } catch (fallo) {
        invoicesGuardados = false
        console.warn("No se pudieron guardar las facturas:", fallo)
      }

      if (invoicesGuardados) {
        await notify.exito(resumenConservados(conservados) || respuesta?.message || "Cambios guardados")
      } else {
        await notify.aviso(
          "El viaje se guardó, pero los números de invoice no. Abre el viaje y guárdalo de nuevo.",
          "Invoices sin guardar",
        )
      }
      navigate("/admin-trips")
    } catch (fallo) {
      notify.error(fallo)
    }
  }, [datosViaje, etapas, guardarViaje, navigate, opciones, revisar, tripId, viaje])

  const alCambiarTransnacional = (activo) => {
    setEsTransnacional(activo)
    if (!activo) {
      setEsContinuacion(false)
      setCruce("")
      setMovimiento("")
    }
  }

  const alCambiarContinuacion = (activo) => {
    setEsContinuacion(activo)
    if (!activo) setCruce("")
  }

  const alElegirCruce = (valor) => {
    setCruce(valor)
    const elegido = viajesTransnacionales.find((v) => valorViajeTransnacional(v) === valor)
    setMovimiento(siguienteMovimiento(elegido))
  }

  const propsFormulario = {
    key: `viaje-${versionFormulario}`,
    tripNumber: numeroViaje,
    countryCode: pais,
    tripYear: anio,
    isTransnational: esTransnacional,
    isContinuation: esContinuacion,
    transnationalNumber: cruce,
    movementNumber: movimiento,
    onSuccess: () => setVersionFormulario((version) => version + 1),
    initialTripData: viaje,
    etapas,
    setEtapas,
    formData: datosViaje,
    setFormData: setDatosViaje,
    onSaveOverride: () => conCandado(guardarCambios),
    guardando,
  }

  if (isLoading) {
    return (
      <Container maxWidth="xl" disableGutters>
        <PantallaEsqueleto columnas={4} filas={5} />
      </Container>
    )
  }

  return (
    <Container maxWidth="xl" disableGutters>
      <PageHeader
        titulo="Editar Viaje (Up Coming)"
        acciones={
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(-1)}
            sx={{ fontWeight: 600, bgcolor: "var(--surface)", borderColor: COLOR.BORDE_FUERTE, color: COLOR.TEXTO_SUAVE }}
          >
            Cancelar
          </Button>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {mensajeDeError(error)}
        </Alert>
      )}

      <PanelConfiguracionViaje
        pais={pais}
        onPaisChange={setPais}
        anio={anio}
        onAnioChange={setAnio}
        numeroViaje={numeroViaje}
        anioDosDigitos={anioApi}
        esTransnacional={esTransnacional}
        onTransnacionalChange={alCambiarTransnacional}
        esContinuacion={esContinuacion}
        onContinuacionChange={alCambiarContinuacion}
        cruceSeleccionado={cruce}
        onCruceChange={alElegirCruce}
        viajesTransnacionales={viajesTransnacionales}
        paisOpuesto={paisOpuesto}
        movimiento={movimiento}
        onMovimientoChange={setMovimiento}
      />

      <FormulariosViaje
        pais={pais}
        pestana={pestana}
        onPestanaChange={setPestana}
        propsFormulario={propsFormulario}
        onDocumentoDeCruce={gastoDtops.alSubirDocumento}
      />

      <GastoDtopsPendiente gasto={gastoDtops} />

      {dialogo}
    </Container>
  )
}
