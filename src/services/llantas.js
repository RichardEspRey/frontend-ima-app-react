import { fechaISOLocal } from '../utils/fechas';
import { conCambio } from '../utils/llantas';
import { unidadesDeEjemplo } from './llantasEjemplo';

export const SON_DATOS_DE_EJEMPLO = true;

export const obtenerUnidadesConLlantas = async () => unidadesDeEjemplo();

export const registrarCambioDeLlantas = async (unidad, posiciones) => conCambio(unidad, posiciones, fechaISOLocal());
