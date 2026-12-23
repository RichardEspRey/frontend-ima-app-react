import { useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown"
import { ChartBarIcon } from "@phosphor-icons/react/dist/csr/ChartBar"
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus"
import { Box, Collapse, Paper, Stack, Typography } from "../../shared/ui/piezas"

import { ExpenseTypeChart } from "../../features/expense-manager/ui/ExpenseTypeChart"
import {
  CATALOGO_GASTOS,
  TODOS,
  categoriasDeTipo,
  etiquetasDe,
  filaPorEtiqueta,
  filtrarGastos,
  ordenarGastos,
  paisesDe,
  siguienteOrden,
  subcategoriasDeCategoria,
  totalMXN,
  totalesDe,
  useCatalogoGastos,
  useGastos,
  useIdsConSolicitud,
  useFetchExchangeRate,
  useGastosFiltrosStore,
} from "../../entities/expense"
import { FiltrosGastos, TablaGastos } from "../../features/expense-manager"
import { useOrdenesDeGastos } from "../../entities/maintenance-point"
import { CrearOrdenDeGastoDialog, ModalNuevoGasto, SolicitarEliminacionDialog, SolicitudesEliminacion } from "../../features/expense-manager"
import { PERMISOS, useSesion } from "../../shared/auth"
import { ENTIDAD_HISTORIAL, PERMISO_HISTORIAL } from "../../entities/audit"
import { HistorialDialog } from "../../features/historial"
import { useAuthStore } from "../../entities/session"
import { COLOR } from "../../shared/ui/tokens"
import { AvisoCarga, BotonActualizar, PageHeader, Pestanas, Selector } from "../../shared/ui"
import { cn } from "../../shared/ui/clases"
import { Boton } from "../../shared/ui/controles/boton"
import { useActualizarPantalla } from "../../shared/api"

const OPCIONES_PAIS_GRAFICA = [
  { valor: "US", etiqueta: "USA" },
  { valor: "MX", etiqueta: "México" },
]

/**
 * Los filtros que cuentan para el contador y para el renglón de totales.
 *
 * @param {object} filtros Lo que hay puesto.
 * @returns {number} Cuántos están activos.
 */
function contarFiltros(filtros) {
  return [
    filtros.search,
    filtros.filterCountry !== TODOS,
    filtros.filterType !== TODOS,
    filtros.filterCategory !== TODOS,
    filtros.filterSubcategory !== TODOS,
    filtros.filterDescription.trim(),
    filtros.startDate,
    filtros.endDate,
  ].filter(Boolean).length
}

/**
 * Pestaña de revisión de solicitudes de eliminación; los avisos de la campana abren aquí.
 *
 * @type {string}
 */
const PESTANA_SOLICITUDES = "solicitudes"

/**
 * Expense Manager: la administración general de gastos.
 *
 * Trae los 1 638 gastos de una vez y filtra, ordena y pagina en el navegador.
 * Los filtros viven en un store para que sigan puestos al volver de editar un
 * gasto, que es lo que se hace todo el día desde aquí.
 *
 * @returns {object} La pantalla renderizada.
 */
export default function ExpenseManagerPage() {
  const { usuario, esTotal, can } = useSesion()
  const puedeEliminar = esTotal || can(PERMISOS.GASTOS_ELIMINAR)
  const location = useLocation()
  const [pestana, setPestana] = useState(location.state?.pestana === PESTANA_SOLICITUDES ? PESTANA_SOLICITUDES : "gastos")
  const [gastoASolicitar, setGastoASolicitar] = useState(null)
  const [historialGasto, setHistorialGasto] = useState(null)
  const [gastoParaOrden, setGastoParaOrden] = useState(null)
  const { data: ligas } = useOrdenesDeGastos()
  const veHistorial = useAuthStore((estado) => estado.userPermissions)?.[PERMISO_HISTORIAL] === true
  const { data: idsConSolicitud = new Set(), refetch: refrescarSolicitudes } = useIdsConSolicitud()

  useEffect(() => {
    if (location.state?.pestana === PESTANA_SOLICITUDES) setPestana(PESTANA_SOLICITUDES)
  }, [location.state])
  const { actualizar, actualizando } = useActualizarPantalla()
  const [graficaAbierta, setGraficaAbierta] = useState(false)
  const [paisGrafica, setPaisGrafica] = useState("US")
  const [modalAbierto, setModalAbierto] = useState(false)

  const {
    page: pagina,
    rowsPerPage: porPagina,
    orden,
    showFilters: filtrosAbiertos,
    set: setEstado,
    setFiltro,
    limpiarFiltros,
    ...resto
  } = useGastosFiltrosStore()

  const filtros = useMemo(
    () => ({
      search: resto.search,
      filterCountry: resto.filterCountry,
      filterType: resto.filterType,
      filterCategory: resto.filterCategory,
      filterSubcategory: resto.filterSubcategory,
      filterDescription: resto.filterDescription,
      startDate: resto.startDate,
      endDate: resto.endDate,
    }),
    [
      resto.search,
      resto.filterCountry,
      resto.filterType,
      resto.filterCategory,
      resto.filterSubcategory,
      resto.filterDescription,
      resto.startDate,
      resto.endDate,
    ],
  )

  const { data: gastos = [], isLoading, error, refetch } = useGastos()
  const { data: tipos = [] } = useCatalogoGastos(CATALOGO_GASTOS.TIPOS)
  const { data: categorias = [] } = useCatalogoGastos(CATALOGO_GASTOS.CATEGORIAS)
  const { data: subcategorias = [] } = useCatalogoGastos(CATALOGO_GASTOS.SUBCATEGORIAS)

  const { exchangeRate: mxnRate, fetchExchangeRate } = useFetchExchangeRate()
  useEffect(() => {
    fetchExchangeRate()
  }, [fetchExchangeRate])

  const tipoElegido = useMemo(
    () => filaPorEtiqueta(tipos, filtros.filterType),
    [tipos, filtros.filterType],
  )
  const categoriaElegida = useMemo(
    () => filaPorEtiqueta(categorias, filtros.filterCategory),
    [categorias, filtros.filterCategory],
  )

  const opciones = useMemo(
    () => ({
      paises: paisesDe(gastos),
      tipos: etiquetasDe(tipos),
      categorias: categoriasDeTipo(categorias, tipoElegido),
      subcategorias: subcategoriasDeCategoria(subcategorias, categoriaElegida),
    }),
    [gastos, tipos, categorias, subcategorias, tipoElegido, categoriaElegida],
  )

  const filtrados = useMemo(() => filtrarGastos(gastos, filtros), [gastos, filtros])
  const ordenados = useMemo(
    () => ordenarGastos(filtrados, orden, mxnRate),
    [filtrados, orden, mxnRate],
  )

  const activos = contarFiltros(filtros)

  const totales = useMemo(() => {
    const { usd, mxn, sinConversion } = totalesDe(filtrados, (g) => totalMXN(g, mxnRate))
    return { usd, mxn, sinConversion, cuantos: filtrados.length }
  }, [filtrados, mxnRate])

  const enPantalla =
    porPagina === -1 ? ordenados : ordenados.slice(pagina * porPagina, pagina * porPagina + porPagina)

  useEffect(() => {
    if (isLoading || porPagina === -1) return
    const ultima = Math.max(0, Math.ceil(ordenados.length / porPagina) - 1)
    if (pagina > ultima) setEstado({ page: ultima })
  }, [isLoading, ordenados.length, porPagina, pagina, setEstado])

  useEffect(() => {
    if (tipos.length === 0) return

    if (filtros.filterType !== TODOS && !opciones.tipos.includes(filtros.filterType)) {
      setEstado({ filterType: TODOS, filterCategory: TODOS, filterSubcategory: TODOS, page: 0 })
    } else if (
      filtros.filterCategory !== TODOS &&
      !opciones.categorias.includes(filtros.filterCategory)
    ) {
      setEstado({ filterCategory: TODOS, filterSubcategory: TODOS, page: 0 })
    } else if (
      filtros.filterSubcategory !== TODOS &&
      !opciones.subcategorias.includes(filtros.filterSubcategory)
    ) {
      setEstado({ filterSubcategory: TODOS, page: 0 })
    }
  }, [tipos.length, opciones, filtros, setEstado])

  const cambiarFiltro = (campo, valor) => {
    if (campo === "filterType") {
      setFiltro({ filterType: valor, filterCategory: TODOS, filterSubcategory: TODOS })
    } else if (campo === "filterCategory") {
      setFiltro({ filterCategory: valor, filterSubcategory: TODOS })
    } else {
      setFiltro({ [campo]: valor })
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Administrador de gastos"
        acciones={
          <>
            <BotonActualizar onActualizar={actualizar} actualizando={actualizando} />
            <Boton variant="contorno" aria-expanded={graficaAbierta} onClick={() => setGraficaAbierta((abierta) => !abierta)}>
              <ChartBarIcon />Gráfica de gastos
              <CaretDownIcon className={cn("transition-transform duration-200 ease-salida", graficaAbierta && "rotate-180")} />
            </Boton>
            <Boton onClick={() => setModalAbierto(true)}>
              <PlusIcon weight="bold" />Nuevo gasto
            </Boton>
          </>
        }
      />

      {puedeEliminar && (
        <Pestanas
          valor={pestana}
          onChange={setPestana}
          sx={{ mb: 3 }}
          pestanas={[
            { id: "gastos", etiqueta: "Gastos" },
            {
              id: PESTANA_SOLICITUDES,
              etiqueta:
                idsConSolicitud.size > 0 ? `Solicitudes de eliminación · ${idsConSolicitud.size}` : "Solicitudes de eliminación",
            },
          ]}
        />
      )}

      {puedeEliminar && pestana === PESTANA_SOLICITUDES ? (
        <SolicitudesEliminacion idUsuario={usuario?.id} />
      ) : (
        <>
      <Collapse in={graficaAbierta}>
        <Paper sx={{ p: 3, borderRadius: 2, border: `1px solid ${COLOR.BORDE}`, mb: 3 }} elevation={0}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
            sx={{ mb: 1 }}
          >
            <Box>
              <Typography variant="h6" fontWeight={600} color={COLOR.TINTA} sx={{ lineHeight: 1.3 }}>
                Gastos por tipo (acumulativo mensual)
              </Typography>
              <Typography variant="body2" color={COLOR.APAGADO}>
                Últimos 12 meses · Total por mes dividido por tipo de gasto, en{" "}
                {paisGrafica === "MX" ? "pesos mexicanos" : "dólares"}
              </Typography>
            </Box>
            <Selector
              valor={paisGrafica}
              onChange={setPaisGrafica}
              opciones={OPCIONES_PAIS_GRAFICA}
            />
          </Stack>
          <ExpenseTypeChart gastos={gastos} country={paisGrafica} loading={isLoading} />
        </Paper>
      </Collapse>

      <FiltrosGastos
        filtros={filtros}
        onFiltroChange={cambiarFiltro}
        onLimpiar={limpiarFiltros}
        abiertos={filtrosAbiertos}
        onAlternar={() => setEstado({ showFilters: !filtrosAbiertos })}
        activos={activos}
        opciones={opciones}
        totales={isLoading ? null : totales}
      />

      <AvisoCarga error={error} que="los gastos" hayDatos={gastos.length > 0} onReintentar={refetch} />

      <TablaGastos
        fallo={Boolean(error) && gastos.length === 0}
        gastos={enPantalla}
        total={ordenados.length}
        cargando={isLoading}
        orden={orden}
        onOrdenar={(campo) => setEstado({ orden: siguienteOrden(orden, campo), page: 0 })}
        paginacion={{
          pagina,
          porPagina,
          onPaginaChange: (nueva) => setEstado({ page: nueva }),
          onPorPaginaChange: (nuevo) => setEstado({ rowsPerPage: nuevo, page: 0 }),
        }}
        mxnRate={mxnRate}
        puedeEliminar={puedeEliminar}
        onEliminado={() => {
          refetch()
          refrescarSolicitudes()
        }}
        idsConSolicitud={idsConSolicitud}
        onSolicitar={setGastoASolicitar}
        onHistorial={veHistorial ? setHistorialGasto : undefined}
        ordenesPorGasto={ligas?.ordenes}
        onCrearOrden={ligas?.disponible ? setGastoParaOrden : undefined}
      />

        </>
      )}

      <SolicitarEliminacionDialog gasto={gastoASolicitar} onClose={() => setGastoASolicitar(null)} />

      <HistorialDialog
        entidad={historialGasto ? ENTIDAD_HISTORIAL.GASTO : null}
        id={historialGasto?.id_gasto}
        titulo={`Gasto #${historialGasto?.id_gasto ?? ""}`}
        onClose={() => setHistorialGasto(null)}
      />

      {gastoParaOrden && (
        <CrearOrdenDeGastoDialog
          gasto={gastoParaOrden}
          ordenes={ligas?.ordenes.get(String(gastoParaOrden.id_gasto))}
          onClose={() => setGastoParaOrden(null)}
        />
      )}

      <ModalNuevoGasto
        open={modalAbierto}
        puedeSeguirPendiente={ligas?.disponible === true}
        onClose={() => setModalAbierto(false)}
        onSuccess={() => {
          setModalAbierto(false)
          refetch()
        }}
      />
    </Box>
  )
}
