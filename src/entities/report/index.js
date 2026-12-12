export {
  aDia,
  aMes,
  etiquetaMes,
  normalizarFinanzas,
  normalizarMantenimiento,
  agruparDieselPorMes,
  ultimosMeses,
} from "./model/graficas"

export {
  GRAFICAS,
  llaveGrafica,
  obtenerGrafica,
  useGrafica,
  useGraficas,
} from "./api/graficas"

export {
  REPORTE_TOTAL_VACIO,
  normalizarReporteTotal,
  sumarMontos,
  totalesReporte,
  fechaLarga,
  rangoReporteValido,
} from "./model/reporteTotal"

export { obtenerReporteTotal, useReporteTotal } from "./api/reporteTotal"
