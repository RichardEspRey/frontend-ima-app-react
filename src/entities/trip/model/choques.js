import { format, isValid } from 'date-fns';
import { nombreDocumento } from './documentos';

/**
 * La versión de quien está guardando.
 *
 * @type {string}
 */
export const MIO = 'mio';
/**
 * La versión que ya está en el servidor, guardada por otra persona.
 *
 * @type {string}
 */
export const SUYO = 'suyo';

const FECHAS = new Set(['return_date', 'loading_date', 'delivery_date', 'date_of_departure']);
const NUMEROS = new Set(['rate_tarifa', 'millas_pcmiller', 'millas_pcmiller_practicas']);

const CAMPOS_VIAJE = [
  { etiqueta: 'Trip Number', claves: ['trip_number'] },
  { etiqueta: 'Operador', claves: ['driver_id'], acompanan: ['driver_nombre'] },
  { etiqueta: 'Segundo operador', claves: ['driver_id_second'], acompanan: ['driver_second_nombre'] },
  { etiqueta: 'Camión', claves: ['truck_id'], acompanan: ['truck_unidad'] },
  { etiqueta: 'Caja', claves: ['caja_id', 'caja_externa_id'], acompanan: ['caja_no_caja', 'caja_externa_no_caja'] },
  { etiqueta: 'Fecha de regreso', claves: ['return_date'] },
  { etiqueta: 'País base', claves: ['country_code'] },
  { etiqueta: 'Viaje transnacional', claves: ['is_transnational', 'transnational_number', 'movement_number'] },
];

const CAMPOS_ETAPA = [
  { etiqueta: 'Compañía', claves: ['company_id'] },
  { etiqueta: 'Dirección del viaje', claves: ['travel_direction'] },
  { etiqueta: 'CI Number', claves: ['ci_number'] },
  { etiqueta: 'Bodega origen', claves: ['warehouse_origin_id'] },
  { etiqueta: 'Origen', claves: ['origin'] },
  { etiqueta: 'Zip origen', claves: ['zip_code_origin'] },
  { etiqueta: 'Bodega destino', claves: ['warehouse_destination_id'] },
  { etiqueta: 'Destino', claves: ['destination'] },
  { etiqueta: 'Zip destino', claves: ['zip_code_destination'] },
  { etiqueta: 'Fecha de carga', claves: ['loading_date'] },
  { etiqueta: 'Fecha de salida', claves: ['date_of_departure'] },
  { etiqueta: 'Fecha de entrega', claves: ['delivery_date'] },
  { etiqueta: 'Cita de entrega', claves: ['time_of_delivery'] },
  { etiqueta: 'Tarifa', claves: ['rate_tarifa'] },
  { etiqueta: 'Invoice Number', claves: ['invoice_number'] },
  { etiqueta: 'Millas cortas', claves: ['millas_pcmiller'] },
  { etiqueta: 'Millas prácticas', claves: ['millas_pcmiller_practicas'] },
  { etiqueta: 'Comentarios', claves: ['comments'] },
];

const CAMPOS_PARADA = [
  { etiqueta: 'Lugar', claves: ['location'] },
  { etiqueta: 'Cita', claves: ['time_of_delivery'] },
];

/**
 * Un valor en una forma que se puede comparar entre la pantalla y la API.
 *
 * La misma tarifa llega como `"5000.00"` y se teclea `5000`; la misma fecha es un `Date`
 * en pantalla y un texto en la API. Sin esto todo parecería haber cambiado.
 *
 * @param {string} campo El campo.
 * @param {*} valor Su valor.
 * @returns {string} El valor comparable; vacío si no hay.
 */
export const valorComparable = (campo, valor) => {
  if (valor === null || valor === undefined) return '';
  if (valor instanceof Date) return isValid(valor) ? format(valor, 'yyyy-MM-dd') : '';
  const texto = String(valor).trim();
  if (FECHAS.has(campo)) return texto.startsWith('0000') ? '' : texto.slice(0, 10);
  if (campo === 'time_of_delivery') return texto.slice(0, 5);
  if (NUMEROS.has(campo) && texto !== '' && Number.isFinite(Number(texto))) return String(Number(texto));
  return texto;
};

const firmaCampos = (campos, objeto) =>
  JSON.stringify(campos.flatMap(({ claves }) => claves.map((clave) => valorComparable(clave, objeto?.[clave]))));

const firmaDocumento = (doc, original) => {
  if (!doc) return '';
  if (doc.hasNewFile) return 'nuevo';
  const ruta = doc.serverPath ?? original?.serverPath ?? '';
  return JSON.stringify([doc.document_id ?? '', doc.vencimiento ?? '', ruta]);
};

const firmaParada = (parada) => firmaCampos(CAMPOS_PARADA, parada);
const firmaParadaCompleta = (parada) => firmaParada(parada) + firmaDocumento(parada.bl_firmado_doc);

const firmaEtapa = (etapa) => etapa.stageType + firmaCampos(CAMPOS_ETAPA, etapa);
const firmaEtapaCompleta = (etapa) =>
  JSON.stringify([
    firmaEtapa(etapa),
    Object.entries(etapa.documentos || {}).filter(([, doc]) => doc).map(([tipo, doc]) => tipo + firmaDocumento(doc)).sort(),
    (etapa.stops_in_transit || []).map(firmaParadaCompleta),
  ]);

const soloNuevo = (doc) => (doc?.hasNewFile ? { ...doc, document_id: null } : null);

const paradaSinServidor = (parada, indice) => ({
  ...parada,
  stop_id: `new-stop-${parada.stop_id}-${indice}`,
  bl_firmado_doc: soloNuevo(parada.bl_firmado_doc),
});

const etapaSinServidor = (etapa) => ({
  ...etapa,
  trip_stage_id: `new-stage-${etapa.trip_stage_id}`,
  documentos: Object.fromEntries(Object.entries(etapa.documentos || {}).map(([tipo, doc]) => [tipo, soloNuevo(doc)])),
  stops_in_transit: (etapa.stops_in_transit || []).map(paradaSinServidor),
});

/**
 * Junta los cambios de dos personas sobre el mismo viaje.
 *
 * Compara tres versiones: como se abrió (`base`), como la dejó quien guarda (`mio`) y como
 * está ahora en el servidor (`suyo`). Lo que cambió uno solo se conserva; lo que cambiaron
 * los dos sale en `choques` para preguntar, y se vuelve a llamar con las `elecciones`.
 *
 * Las etapas y paradas nuevas de los dos que son idénticas se toman por la misma: es lo
 * que pasa al reintentar un guardado que sí llegó pero cuya respuesta se perdió.
 *
 * @param {object} versiones Las tres versiones y lo elegido.
 * @param {object} versiones.base `{datos, etapas}` como se abrió.
 * @param {object} versiones.mio `{datos, etapas}` de la pantalla.
 * @param {object} versiones.suyo `{datos, etapas}` del servidor.
 * @param {object} [versiones.elecciones] De id de choque a `MIO` o `SUYO`.
 * @param {Function} [versiones.nombrar] Recibe `(campo, valor, objeto)` y da el texto a mostrar, o `null`.
 * @returns {{datos: object, etapas: Array, choques: Array, conservados: Array.<string>}} El viaje junto.
 */
export const fusionarViaje = ({ base, mio, suyo, elecciones = {}, nombrar = () => null }) => {
  const choques = [];
  const conservados = [];

  const resolver = ({ id, donde, etiqueta, original, propio, ajeno, textoMio, textoSuyo }) => {
    if (ajeno === original || propio === ajeno) return MIO;
    if (propio === original) {
      conservados.push(`${donde} · ${etiqueta}`);
      return SUYO;
    }
    if (elecciones[id]) return elecciones[id];
    choques.push({ id, donde, etiqueta, mio: textoMio, suyo: textoSuyo });
    return MIO;
  };

  const texto = (campo, objeto) => {
    const partes = campo.claves
      .filter((clave) => valorComparable(clave, objeto?.[clave]) !== '')
      .map((clave) => nombrar(clave, objeto[clave], objeto) ?? valorComparable(clave, objeto[clave]));
    return partes.join(' · ') || 'Vacío';
  };

  const fusionarCampos = (campos, versiones, prefijo, donde) => {
    const elegidos = {};
    const origen = {};
    campos.forEach((campo) => {
      if (!campo.claves.every((clave) => clave in versiones.mio)) return;
      const de = resolver({
        id: `${prefijo}:${campo.claves[0]}`,
        donde,
        etiqueta: campo.etiqueta,
        original: firmaCampos([campo], versiones.base),
        propio: firmaCampos([campo], versiones.mio),
        ajeno: firmaCampos([campo], versiones.suyo),
        textoMio: texto(campo, versiones.mio),
        textoSuyo: texto(campo, versiones.suyo),
      });
      origen[campo.claves[0]] = de;
      [...campo.claves, ...(campo.acompanan || [])].forEach((clave) => { elegidos[clave] = versiones[de][clave]; });
    });
    return { elegidos, origen };
  };

  const fusionarDocumento = (versiones, id, donde, etiqueta) => {
    const describir = (doc) => (doc ? [doc.fileName, doc.vencimiento && `vence ${doc.vencimiento}`].filter(Boolean).join(', ') : 'Sin archivo');
    const de = resolver({
      id,
      donde,
      etiqueta,
      original: firmaDocumento(versiones.base),
      propio: firmaDocumento(versiones.mio, versiones.base),
      ajeno: firmaDocumento(versiones.suyo),
      textoMio: describir(versiones.mio),
      textoSuyo: describir(versiones.suyo),
    });
    if (de === SUYO) return versiones.suyo ?? null;
    if (!versiones.mio) return versiones.mio ?? null;
    return { ...versiones.mio, document_id: versiones.suyo?.document_id ?? versiones.mio.document_id };
  };

  const fusionarLista = ({ listas, clave, firma, firmaCompleta, unir, sinServidor, prefijo, nombre }) => {
    const id = (elemento) => String(elemento[clave]);
    const enBase = new Map(listas.base.map((e) => [id(e), e]));
    const enSuyo = new Map(listas.suyo.map((e) => [id(e), e]));
    const enMio = new Set(listas.mio.map(id));
    const nuevosSuyos = listas.suyo.filter((e) => !enBase.has(id(e)));
    const emparejados = new Set();
    const gemelo = (elemento) => {
      const igual = nuevosSuyos.find((e) => !emparejados.has(id(e)) && firma(e) === firma(elemento));
      if (igual) emparejados.add(id(igual));
      return igual;
    };

    const salida = [];
    let cambioLaLista = false;

    listas.mio.forEach((propio, indice) => {
      const original = enBase.get(id(propio));
      const titulo = nombre(propio, indice);
      if (!original) {
        const igual = gemelo(propio);
        if (igual) cambioLaLista = true;
        salida.push(igual ? unir({ base: igual, mio: propio, suyo: igual }, titulo) : propio);
        return;
      }
      const actual = enSuyo.get(id(propio)) ?? gemelo(original);
      if (actual) {
        salida.push(unir({ base: original, mio: propio, suyo: actual }, titulo));
        return;
      }
      const de = resolver({
        id: `${prefijo}:${id(propio)}:eliminada`,
        donde: titulo,
        etiqueta: 'La eliminó otra persona',
        original: firmaCompleta(original),
        propio: firmaCompleta(propio),
        ajeno: 'eliminada',
        textoMio: 'Conservarla con tus cambios',
        textoSuyo: 'Dejarla eliminada',
      });
      cambioLaLista = true;
      if (de === MIO) salida.push(sinServidor(propio, indice));
    });

    const insertar = (elemento) => {
      const lugar = listas.suyo.indexOf(elemento);
      const anteriores = listas.suyo.slice(0, lugar).map(id).reverse();
      const vecino = anteriores.find((previo) => salida.some((e) => id(e) === previo));
      const posicion = vecino === undefined ? 0 : salida.findIndex((e) => id(e) === vecino) + 1;
      salida.splice(posicion, 0, elemento);
      cambioLaLista = true;
    };

    listas.base.forEach((original, indice) => {
      if (enMio.has(id(original))) return;
      const actual = enSuyo.get(id(original)) ?? gemelo(original);
      if (!actual) return;
      const de = resolver({
        id: `${prefijo}:${id(original)}:quitada`,
        donde: nombre(original, indice),
        etiqueta: 'Tú la eliminaste y otra persona la cambió',
        original: firmaCompleta(original),
        propio: 'eliminada',
        ajeno: firmaCompleta(actual),
        textoMio: 'Eliminarla',
        textoSuyo: 'Conservarla con sus cambios',
      });
      if (de === SUYO) insertar(actual);
    });

    nuevosSuyos.filter((e) => !emparejados.has(id(e))).forEach((nuevo) => {
      conservados.push(`${nombre(nuevo, listas.suyo.indexOf(nuevo))} · agregada por otra persona`);
      insertar(nuevo);
    });

    return { salida, cambioLaLista };
  };

  const unirParada = (prefijo) => (versiones, donde) => {
    const llave = `${prefijo}:${versiones.mio.stop_id}`;
    return {
      ...versiones.mio,
      ...versiones.suyo,
      ...fusionarCampos(CAMPOS_PARADA, versiones, llave, donde).elegidos,
      bl_firmado_doc: fusionarDocumento(
        { base: versiones.base.bl_firmado_doc, mio: versiones.mio.bl_firmado_doc, suyo: versiones.suyo.bl_firmado_doc },
        `${llave}:bl`, donde, 'BL firmado'
      ),
    };
  };

  const unirEtapa = (versiones, donde) => {
    const prefijo = `etapa:${versiones.mio.trip_stage_id}`;
    const { elegidos, origen } = fusionarCampos(CAMPOS_ETAPA, versiones, prefijo, donde);
    const cambieEstatus = versiones.mio.estatus !== versiones.base.estatus;
    const estatus = origen.ci_number === SUYO || !cambieEstatus ? versiones.suyo.estatus : versiones.mio.estatus;

    const tipos = new Set([...Object.keys(versiones.mio.documentos || {}), ...Object.keys(versiones.suyo.documentos || {})]);
    const documentos = Object.fromEntries([...tipos].map((tipo) => [
      tipo,
      fusionarDocumento(
        { base: versiones.base.documentos?.[tipo], mio: versiones.mio.documentos?.[tipo], suyo: versiones.suyo.documentos?.[tipo] },
        `${prefijo}:doc:${tipo}`, donde, nombreDocumento(tipo)
      ),
    ]));

    const paradas = fusionarLista({
      listas: {
        base: versiones.base.stops_in_transit || [],
        mio: versiones.mio.stops_in_transit || [],
        suyo: versiones.suyo.stops_in_transit || [],
      },
      clave: 'stop_id',
      firma: firmaParada,
      firmaCompleta: firmaParadaCompleta,
      unir: unirParada(`${prefijo}:parada`),
      sinServidor: paradaSinServidor,
      prefijo: `${prefijo}:parada`,
      nombre: (_, indice) => `${donde}, parada ${indice + 1}`,
    });

    return {
      ...versiones.mio,
      ...versiones.suyo,
      ...elegidos,
      stage_number: versiones.mio.stage_number,
      estatus,
      documentos,
      stops_in_transit: paradas.salida,
    };
  };

  const viaje = fusionarCampos(CAMPOS_VIAJE, { base: base.datos, mio: mio.datos, suyo: suyo.datos }, 'viaje', 'Datos del viaje');
  const { salida, cambioLaLista } = fusionarLista({
    listas: { base: base.etapas, mio: mio.etapas, suyo: suyo.etapas },
    clave: 'trip_stage_id',
    firma: firmaEtapa,
    firmaCompleta: firmaEtapaCompleta,
    unir: unirEtapa,
    sinServidor: etapaSinServidor,
    prefijo: 'etapa',
    nombre: (etapa, indice) => `Etapa ${etapa.stage_number ?? indice + 1}`,
  });

  return {
    datos: { ...mio.datos, ...viaje.elegidos },
    etapas: cambioLaLista ? salida.map((etapa, indice) => ({ ...etapa, stage_number: indice + 1 })) : salida,
    choques,
    conservados,
  };
};

/**
 * Las etapas que hay que pedirle a la API que borre.
 *
 * Se compara contra lo que hay ahora en el servidor, no contra lo que había al abrir.
 *
 * @param {Array} [etapasDelServidor] Las etapas actuales.
 * @param {Array} [etapasFinales] Las que deben quedar.
 * @returns {Array} Los ids a borrar.
 */
export const etapasPorEliminar = (etapasDelServidor = [], etapasFinales = []) => {
  const quedan = new Set(etapasFinales.map((etapa) => String(etapa.trip_stage_id)));
  return etapasDelServidor.map((etapa) => etapa.trip_stage_id).filter((id) => id && !quedan.has(String(id)));
};

const CATALOGO_DE = {
  driver_id: 'drivers',
  driver_id_second: 'drivers',
  truck_id: 'trucks',
  caja_id: 'trailers',
  caja_externa_id: 'externalTrailers',
  company_id: 'companies',
  warehouse_origin_id: 'warehouses',
  warehouse_destination_id: 'warehouses',
};

const NOMBRE_EN = {
  driver_id: 'driver_nombre',
  driver_id_second: 'driver_second_nombre',
  truck_id: 'truck_unidad',
  caja_id: 'caja_no_caja',
  caja_externa_id: 'caja_externa_no_caja',
  company_id: 'nombre_compania',
  warehouse_origin_id: 'warehouse_origin_name',
  warehouse_destination_id: 'warehouse_destination_name',
};

/**
 * Cómo se lee cada valor al preguntar: el nombre del operador y no su id.
 *
 * @param {object} catalogos Listas de `{value, label}`: `drivers`, `trucks`, `trailers`, `externalTrailers`, `companies` y `warehouses`.
 * @returns {Function} El `nombrar` de {@link fusionarViaje}.
 */
export const crearNombrador = (catalogos) => (campo, valor, objeto) => {
  if (FECHAS.has(campo)) {
    const [anio, mes, dia] = valorComparable(campo, valor).split('-');
    return `${dia}/${mes}/${anio}`;
  }
  if (campo === 'rate_tarifa') return `$${Number(valor).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  if (campo === 'is_transnational') return String(valor) === '1' ? 'Sí' : 'No';
  if (!CATALOGO_DE[campo]) return null;
  const opcion = (catalogos[CATALOGO_DE[campo]] || []).find((o) => String(o.value) === String(valor));
  return opcion?.label ?? objeto?.[NOMBRE_EN[campo]] ?? null;
};

/**
 * El aviso de lo que se conservó de otra persona.
 *
 * @param {Array.<string>} conservados Los de {@link fusionarViaje}.
 * @returns {string} El texto, o vacío si no hubo nada.
 */
export const resumenConservados = (conservados) => {
  if (conservados.length === 0) return '';
  const visibles = conservados.slice(0, 4).join('; ');
  const resto = conservados.length - 4;
  return `También se conservó lo que cambió otra persona: ${visibles}${resto > 0 ? ` y ${resto} más` : ''}.`;
};
