export {
  ZONA_BITACORA,
  MODULOS,
  moduloDe,
  accionDe,
  accionDeFila,
  fechaUtcADate,
  horaLocal,
  inicioDelDiaEnUtc,
  diaSiguiente,
  hoyLocal,
  restarDias,
  rangoEnUtc,
  leerDatos,
  nombreDeUsuario,
  textoDeApp,
} from "./model/bitacora"

export { RESULTADO, SIGNIFICADO, resultadoDe, explicarResultado, textoDeDato } from "./model/resultado"

export {
  LLAVE_BITACORA,
  obtenerBitacora,
  obtenerDetalleBitacora,
  obtenerFiltrosBitacora,
  useBitacora,
  useDetalleBitacora,
  useFiltrosBitacora,
  obtenerHistorial,
  useHistorial,
} from "./api/bitacora"

export {
  ENTIDAD_HISTORIAL,
  PERMISO_HISTORIAL,
  INICIO_BITACORA,
  TABLA_RAIZ,
  etiquetaTabla,
  etiquetaCampo,
  textoDeValor,
  autorDeCambio,
  describirCambio,
  agruparHistorial,
} from "./model/historial"
