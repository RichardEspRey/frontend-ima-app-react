import { useMemo, useState } from "react"
import {
  Box, Button, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from "@mui/material"
import AssessmentIcon from "@mui/icons-material/Assessment"
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward"
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward"
import RefreshIcon from "@mui/icons-material/Refresh"
import { BarChart } from "@mui/x-charts/BarChart"
import { LineChart } from "@mui/x-charts/LineChart"
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine"
import {
  GRAFICAS, PERIODOS_PRECIO, RANGOS_HISTORIAL, dieselPorMes, dinero, dineroCorto, finanzasPorMes, mantenimientoPorMes,
  mesCerrado, numero, preciosEnRango, promedio, suma, ultimosMeses, useGraficas, variacion,
} from "../../entities/report"
import { ReporteTotalModal } from "../../features/reporte-total"
import {
  COLOR, DARK_BTN_SX, HEADER_CELL_SX, HEADER_ROW_SX, PAGE_SHELL_SX, PageHeader, Pestanas, SECTION_LABEL_SX, SERIE,
  TABLE_CONTAINER_SX, describirError,
} from "../../shared/ui"

const PRINCIPAL = SERIE[0]
const SECUNDARIA = SERIE[1]
const ALTO_GRAFICA = 300

const GRAFICA_SX = {
  "& .MuiChartsAxis-line, & .MuiChartsAxis-tick": { stroke: COLOR.BORDE },
  "& .MuiChartsAxis-tickLabel": { fill: COLOR.APAGADO, fontSize: 12 },
  "& .MuiChartsGrid-line": { stroke: COLOR.RELLENO },
  "& .MuiChartsLegend-label": { color: COLOR.TEXTO_SUAVE, fontWeight: 600 },
}

const EJE_DINERO = [{ valueFormatter: dineroCorto, width: 56 }]
const LEYENDA_ARRIBA = { legend: { position: { vertical: "top", horizontal: "start" } } }
const PESTANAS_SX = { mb: 0 }

const FACTURACION = [
  { id: GRAFICAS.FINANZAS, etiqueta: "Global" },
  { id: GRAFICAS.FINANZAS_RTS, etiqueta: "RTS" },
]

const comoPestanas = (opciones) => opciones.map((o) => ({ id: o.valor, etiqueta: o.etiqueta }))

const Tarjeta = ({ titulo, descripcion, accion, children }) => (
  <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, border: `1px solid ${COLOR.BORDE}` }}>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2} flexWrap="wrap" sx={{ mb: 2 }}>
      <Box>
        <Typography fontWeight={800} color={COLOR.TINTA}>{titulo}</Typography>
        {descripcion && <Typography variant="caption" color={COLOR.APAGADO}>{descripcion}</Typography>}
      </Box>
      {accion}
    </Stack>
    {children}
  </Paper>
)

const Estado = ({ consulta, vacio, children }) => {
  if (consulta.isLoading) {
    return (
      <Stack alignItems="center" justifyContent="center" sx={{ height: ALTO_GRAFICA }}>
        <CircularProgress size={24} />
      </Stack>
    )
  }
  if (consulta.error) {
    return (
      <Stack alignItems="center" justifyContent="center" spacing={1} sx={{ height: ALTO_GRAFICA }}>
        <Typography variant="body2" color={COLOR.PELIGRO}>{describirError(consulta.error).mensaje}</Typography>
        <Button size="small" startIcon={<RefreshIcon />} onClick={() => consulta.refetch()} sx={{ textTransform: "none", fontWeight: 700 }}>
          Reintentar
        </Button>
      </Stack>
    )
  }
  if (vacio) {
    return (
      <Stack alignItems="center" justifyContent="center" sx={{ height: ALTO_GRAFICA }}>
        <Typography variant="body2" color={COLOR.TENUE}>No hay datos en este rango.</Typography>
      </Stack>
    )
  }
  return children
}

const Indicador = ({ etiqueta, valor, detalle, cambio, subirEsBueno }) => {
  const hayCambio = cambio !== null && cambio !== undefined
  const sube = hayCambio && cambio > 0
  const neutro = !hayCambio || Math.abs(cambio) < 0.005
  const color = neutro ? COLOR.APAGADO : sube === subirEsBueno ? COLOR.EXITO : COLOR.PELIGRO
  const Flecha = sube ? ArrowUpwardIcon : ArrowDownwardIcon
  return (
    <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: `1px solid ${COLOR.BORDE}` }}>
      <Typography sx={{ ...SECTION_LABEL_SX, textTransform: "uppercase" }}>{etiqueta}</Typography>
      <Typography sx={{ fontSize: "1.75rem", fontWeight: 800, color: COLOR.TINTA, lineHeight: 1.2, mt: 0.75, fontVariantNumeric: "tabular-nums" }}>
        {valor}
      </Typography>
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mt: 0.5, minHeight: 20 }}>
        {hayCambio && (
          <Stack direction="row" alignItems="center" sx={{ color }}>
            <Flecha sx={{ fontSize: 14 }} />
            <Typography variant="caption" fontWeight={800}>{`${Math.abs(cambio * 100).toFixed(1)}%`}</Typography>
          </Stack>
        )}
        <Typography variant="caption" color={COLOR.TENUE} noWrap>{detalle}</Typography>
      </Stack>
    </Paper>
  )
}

const CELDA_NUMERO_SX = { color: COLOR.TEXTO, fontVariantNumeric: "tabular-nums" }
const CABECERA_SX = { ...HEADER_CELL_SX, bgcolor: COLOR.CABECERA }

/**
 * Reportes financieros: indicadores del último mes cerrado y gráficas de
 * facturación, mantenimiento y diesel.
 *
 * Las gráficas se piden en paralelo con `useGraficas`; cada una muestra su propio
 * estado de carga o error. El selector de 6 o 12 meses aplica a todo, incluida la
 * tabla. Las reglas (meses, cobrado contra por cobrar, precios) están en
 * `entities/report`.
 *
 * @returns {object} La pantalla.
 */
export default function ReportsPage() {
  const [meses, setMeses] = useState(12)
  const [fuenteFacturacion, setFuenteFacturacion] = useState(GRAFICAS.FINANZAS)
  const [periodoPrecio, setPeriodoPrecio] = useState("week")
  const [reporteTotalAbierto, setReporteTotalAbierto] = useState(false)

  const [finanzas, rts, mantenimiento, diesel, precios] = useGraficas([
    { op: GRAFICAS.FINANZAS },
    { op: GRAFICAS.FINANZAS_RTS },
    { op: GRAFICAS.MANTENIMIENTO },
    { op: GRAFICAS.DIESEL_TABLA },
    { op: GRAFICAS.DIESEL_COSTO, parametros: { period: periodoPrecio } },
  ])

  const finanzasGlobal = useMemo(() => finanzasPorMes(finanzas.data), [finanzas.data])
  const finanzasRts = useMemo(() => finanzasPorMes(rts.data), [rts.data])
  const mttoTodos = useMemo(() => mantenimientoPorMes(mantenimiento.data), [mantenimiento.data])
  const dieselTodos = useMemo(() => dieselPorMes(diesel.data), [diesel.data])

  const esGlobal = fuenteFacturacion === GRAFICAS.FINANZAS
  const fuente = esGlobal ? finanzas : rts
  const facturacion = useMemo(
    () => ultimosMeses(esGlobal ? finanzasGlobal : finanzasRts, meses),
    [esGlobal, finanzasGlobal, finanzasRts, meses],
  )
  const mtto = useMemo(() => ultimosMeses(mttoTodos, meses), [mttoTodos, meses])
  const dieselMeses = useMemo(() => ultimosMeses(dieselTodos, meses), [dieselTodos, meses])
  const serieDePrecio = useMemo(
    () => preciosEnRango(precios.data ?? [], meses, periodoPrecio),
    [precios.data, meses, periodoPrecio],
  )

  const indicadores = useMemo(() => {
    const fac = mesCerrado(finanzasGlobal)
    const man = mesCerrado(mttoTodos)
    const die = mesCerrado(dieselTodos)
    const enRango = ultimosMeses(finanzasGlobal, meses)
    const facturadoRango = suma(enRango, "facturado")
    const porCobrar = suma(enRango, "porCobrar")
    return [
      {
        etiqueta: `Facturado${fac.ultimo ? ` · ${fac.ultimo.etiqueta}` : ""}`,
        valor: dinero(fac.ultimo?.facturado),
        cambio: variacion(fac.ultimo?.facturado, fac.anterior?.facturado),
        detalle: fac.anterior ? `vs ${fac.anterior.etiqueta}` : "",
        subirEsBueno: true,
      },
      {
        etiqueta: `Por cobrar · ${meses} meses`,
        valor: dinero(porCobrar),
        cambio: null,
        detalle: facturadoRango > 0 ? `${((porCobrar / facturadoRango) * 100).toFixed(1)}% de lo facturado` : "",
        subirEsBueno: false,
      },
      {
        etiqueta: `Mantenimiento${man.ultimo ? ` · ${man.ultimo.etiqueta}` : ""}`,
        valor: dinero(man.ultimo?.total),
        cambio: variacion(man.ultimo?.total, man.anterior?.total),
        detalle: man.anterior ? `vs ${man.anterior.etiqueta}` : "",
        subirEsBueno: false,
      },
      {
        etiqueta: `Diesel por galón${die.ultimo ? ` · ${die.ultimo.etiqueta}` : ""}`,
        valor: dinero(die.ultimo?.precio, 2),
        cambio: variacion(die.ultimo?.precio, die.anterior?.precio),
        detalle: die.anterior ? `vs ${die.anterior.etiqueta}` : "",
        subirEsBueno: false,
      },
    ]
  }, [finanzasGlobal, mttoTodos, dieselTodos, meses])

  const promedioMtto = promedio(mtto.map((m) => m.total))
  const totalGalones = suma(dieselMeses, "galones")
  const totalMonto = suma(dieselMeses, "monto")
  const totalFleetone = suma(dieselMeses, "fleetone")

  return (
    <Box sx={PAGE_SHELL_SX}>
      <PageHeader
        seccion="Reportes"
        titulo="Reportes financieros"
        descripcion="Facturación, cobranza, mantenimiento y diesel mes por mes."
        acciones={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Pestanas valor={meses} onChange={setMeses} pestanas={comoPestanas(RANGOS_HISTORIAL)} sx={PESTANAS_SX} />
            <Button variant="contained" startIcon={<AssessmentIcon />} onClick={() => setReporteTotalAbierto(true)} sx={{ ...DARK_BTN_SX, py: 0.9 }}>
              Reporte total
            </Button>
          </Stack>
        }
      />

      <ReporteTotalModal open={reporteTotalAbierto} onClose={() => setReporteTotalAbierto(false)} />

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" }, mb: 3 }}>
        {indicadores.map((i) => <Indicador key={i.etiqueta} {...i} />)}
      </Box>

      <Stack spacing={3}>
        <Tarjeta
          titulo="Facturación y cobranza"
          descripcion="La barra completa es lo facturado en el mes de entrega; la parte de arriba es lo que falta cobrar."
          accion={<Pestanas valor={fuenteFacturacion} onChange={setFuenteFacturacion} pestanas={FACTURACION} sx={PESTANAS_SX} />}
        >
          <Estado consulta={fuente} vacio={facturacion.length === 0}>
            <BarChart
              dataset={facturacion}
              height={ALTO_GRAFICA + 40}
              xAxis={[{ dataKey: "etiqueta", scaleType: "band", categoryGapRatio: 0.4 }]}
              yAxis={EJE_DINERO}
              series={[
                { dataKey: "cobrado", label: "Cobrado", stack: "facturado", color: PRINCIPAL, valueFormatter: (v) => dinero(v) },
                { dataKey: "porCobrar", label: "Por cobrar", stack: "facturado", color: SECUNDARIA, valueFormatter: (v) => dinero(v) },
              ]}
              grid={{ horizontal: true }}
              borderRadius={4}
              slotProps={LEYENDA_ARRIBA}
              sx={GRAFICA_SX}
            />
          </Estado>
        </Tarjeta>

        <Tarjeta
          titulo="Gastos de mantenimiento"
          descripcion={mtto.length > 0 ? `Promedio de ${dinero(promedioMtto)} al mes en el rango` : undefined}
        >
          <Estado consulta={mantenimiento} vacio={mtto.length === 0}>
            <BarChart
              dataset={mtto}
              height={ALTO_GRAFICA}
              xAxis={[{ dataKey: "etiqueta", scaleType: "band", categoryGapRatio: 0.45 }]}
              yAxis={EJE_DINERO}
              series={[{ dataKey: "total", label: "Mantenimiento", color: PRINCIPAL, valueFormatter: (v) => dinero(v) }]}
              grid={{ horizontal: true }}
              borderRadius={4}
              hideLegend
              sx={GRAFICA_SX}
            >
              <ChartsReferenceLine
                y={promedioMtto}
                label="Promedio"
                labelAlign="end"
                lineStyle={{ stroke: COLOR.TEXTO_SUAVE, strokeDasharray: "4 4", strokeWidth: 1.5 }}
                labelStyle={{ fill: COLOR.TEXTO_SUAVE, fontSize: 11, fontWeight: 700 }}
              />
            </BarChart>
          </Estado>
        </Tarjeta>

        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" } }}>
          <Tarjeta
            titulo="Precio del diesel por galón"
            descripcion="Precio promedio pagado en cada periodo"
            accion={<Pestanas valor={periodoPrecio} onChange={setPeriodoPrecio} pestanas={comoPestanas(PERIODOS_PRECIO)} sx={PESTANAS_SX} />}
          >
            <Estado consulta={precios} vacio={serieDePrecio.length === 0}>
              <LineChart
                dataset={serieDePrecio}
                height={ALTO_GRAFICA}
                xAxis={[{ dataKey: "etiqueta", scaleType: "point" }]}
                yAxis={[{ valueFormatter: (v) => `$${Number(v).toFixed(2)}`, width: 52 }]}
                series={[{
                  dataKey: "precio", label: "Precio por galón", color: PRINCIPAL, curve: "monotoneX",
                  showMark: periodoPrecio === "month", valueFormatter: (v) => dinero(v, 2),
                }]}
                grid={{ horizontal: true }}
                hideLegend
                sx={{ ...GRAFICA_SX, "& .MuiLineElement-root": { strokeWidth: 2 } }}
              />
            </Estado>
          </Tarjeta>

          <Tarjeta titulo="Gasto en diesel" descripcion="Total cargado al mes y cuánto de eso fue con FleetOne">
            <Estado consulta={diesel} vacio={dieselMeses.length === 0}>
              <BarChart
                dataset={dieselMeses}
                height={ALTO_GRAFICA}
                xAxis={[{ dataKey: "etiqueta", scaleType: "band", categoryGapRatio: 0.35, barGapRatio: 0.15 }]}
                yAxis={EJE_DINERO}
                series={[
                  { dataKey: "monto", label: "Total", color: PRINCIPAL, valueFormatter: (v) => dinero(v) },
                  { dataKey: "fleetone", label: "FleetOne", color: SECUNDARIA, valueFormatter: (v) => dinero(v) },
                ]}
                grid={{ horizontal: true }}
                borderRadius={4}
                slotProps={LEYENDA_ARRIBA}
                sx={GRAFICA_SX}
              />
            </Estado>
          </Tarjeta>
        </Box>

        <Tarjeta titulo="Detalle de diesel por mes" descripcion="Galones, gasto y precio promedio de cada mes del rango">
          {diesel.isLoading ? (
            <Stack alignItems="center" sx={{ py: 5 }}><CircularProgress size={24} /></Stack>
          ) : (
            <TableContainer sx={{ ...TABLE_CONTAINER_SX, maxHeight: 480 }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow sx={HEADER_ROW_SX}>
                    <TableCell sx={CABECERA_SX}>Mes</TableCell>
                    <TableCell align="right" sx={CABECERA_SX}>Galones</TableCell>
                    <TableCell align="right" sx={CABECERA_SX}>Gasto total</TableCell>
                    <TableCell align="right" sx={CABECERA_SX}>FleetOne</TableCell>
                    <TableCell align="right" sx={CABECERA_SX}>Precio promedio</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[...dieselMeses].reverse().map((m) => (
                    <TableRow key={m.periodo} hover>
                      <TableCell sx={{ color: COLOR.TINTA, fontWeight: 600 }}>{m.etiqueta}</TableCell>
                      <TableCell align="right" sx={CELDA_NUMERO_SX}>{numero(m.galones, 2)}</TableCell>
                      <TableCell align="right" sx={CELDA_NUMERO_SX}>{dinero(m.monto, 2)}</TableCell>
                      <TableCell align="right" sx={CELDA_NUMERO_SX}>{dinero(m.fleetone, 2)}</TableCell>
                      <TableCell align="right" sx={{ ...CELDA_NUMERO_SX, color: COLOR.TINTA, fontWeight: 700 }}>{dinero(m.precio, 2)}</TableCell>
                    </TableRow>
                  ))}
                  {dieselMeses.length > 0 && (
                    <TableRow sx={{ bgcolor: COLOR.LIENZO, "& td": { fontWeight: 800, color: COLOR.TINTA, fontVariantNumeric: "tabular-nums" } }}>
                      <TableCell>Total</TableCell>
                      <TableCell align="right">{numero(totalGalones, 2)}</TableCell>
                      <TableCell align="right">{dinero(totalMonto, 2)}</TableCell>
                      <TableCell align="right">{dinero(totalFleetone, 2)}</TableCell>
                      <TableCell align="right">{dinero(totalGalones > 0 ? totalMonto / totalGalones : 0, 2)}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Tarjeta>
      </Stack>
    </Box>
  )
}
