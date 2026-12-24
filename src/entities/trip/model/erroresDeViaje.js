import { problemaDeNumero } from '../../../shared/lib/numeros';

const exigir = (condicion, valor, mensaje) => (condicion && !valor ? mensaje : null);

const deEtapa = (etapa, { carga, rutaEnVacio }) => {
  const vacia = etapa.stageType === 'emptyMileage';
  const conCarga = carga && !vacia;
  const conRuta = rutaEnVacio && vacia;
  return {
    company_id: exigir(conCarga, etapa.company_id, 'Elige la compañía.'),
    warehouse_destination_id: exigir(conCarga, etapa.warehouse_destination_id, 'Elige la bodega de destino.'),
    origin: exigir(conRuta, etapa.origin, 'Escribe la ciudad de origen.'),
    destination: exigir(conCarga || conRuta, etapa.destination, 'Escribe la ciudad de destino.'),
    rate_tarifa: problemaDeNumero(etapa.rate_tarifa),
    millas_pcmiller: problemaDeNumero(etapa.millas_pcmiller),
    millas_pcmiller_practicas: problemaDeNumero(etapa.millas_pcmiller_practicas),
  };
};

/**
 * Revisa un viaje y dice qué está mal en cada campo.
 *
 * Los números que no se entienden se marcan siempre. Lo obligatorio depende de la
 * pantalla: el alta pide compañía y destino, y la edición pide operador y camión.
 *
 * @param {object} viaje Lo capturado.
 * @param {object} viaje.datos Los datos generales.
 * @param {Array.<object>} viaje.etapas Las etapas.
 * @param {object} [exige] Qué es obligatorio.
 * @param {boolean} [exige.recursos] Operador y camión.
 * @param {boolean} [exige.carga] Compañía, bodega y destino de las etapas con carga.
 * @param {boolean} [exige.rutaEnVacio] Origen y destino de las etapas vacías.
 * @returns {{campos: object, etapas: Array.<object>, total: number}} Los mensajes generales, los de cada etapa en su orden, y cuántos hay.
 */
export const erroresDeViaje = ({ datos, etapas }, { recursos = false, carga = false, rutaEnVacio = false } = {}) => {
  const campos = {
    driver_id: exigir(recursos, datos.driver_id, 'Elige el operador.'),
    truck_id: exigir(recursos, datos.truck_id, 'Elige el camión.'),
  };
  const porEtapa = etapas.map((etapa) => deEtapa(etapa, { carga, rutaEnVacio }));
  const total = [campos, ...porEtapa].flatMap(Object.values).filter(Boolean).length;
  return { campos, etapas: porEtapa, total };
};
