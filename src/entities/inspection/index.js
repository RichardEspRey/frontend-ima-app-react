export {
  esquemaInspeccion,
  esquemaReporte,
  sinMulta,
  cuentaViolaciones,
  totalCuadra,
  normalizarInspecciones,
} from "./model/inspeccion"

export {
  obtenerInspecciones,
  obtenerCamiones,
  buscarViajes,
  obtenerDescripciones,
  guardarInspeccion,
  eliminarDocumento,
} from "./api/inspecciones"

export { obtenerInspeccionesFinales, obtenerHallazgosFinales, finalizarInspeccion } from "./api/inspeccionFinal"
