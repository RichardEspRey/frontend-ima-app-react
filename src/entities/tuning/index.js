export {
  ESTADO_AFINACION,
  UMBRAL_PROXIMA,
  esquemaAfinacion,
  esquemaHistorial,
  esquemaRegistroDiesel,
  progresoAfinacion,
  estadoAfinacion,
  millasRestantes,
  lecturasSospechosas,
  normalizarLista,
} from "./model/afinacion"

export {
  obtenerAfinaciones,
  obtenerHistorial,
  registrarAfinacion,
  corregirMillas,
  actualizarLimite,
  corregirOdometro,
} from "./api/afinaciones"
