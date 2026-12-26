import dayjs from 'dayjs';
import { conCache, crearCompletador } from '../utils/conCache';
import { mapaDeOrdenes, serviciosDeOrden } from '../utils/ordenDesdeGasto';

const apiHost = import.meta.env.VITE_API_HOST;

const VIGENCIA_CATALOGO_MS = 10 * 60 * 1000;
const VIGENCIA_INSPECCIONES_MS = 60 * 1000;

export const hoy = () => dayjs().format('YYYY-MM-DD');

export const UNIDAD = { CAMION: 'camion', CAJA: 'caja' };

export const COLOR_INSPECCION = { [UNIDAD.CAMION]: '#3b82f6', [UNIDAD.CAJA]: '#a855f7' };

export const ESTATUS_PUNTO = {
    SIN_RESOLVER: 'sin_resolver',
    EN_PENDIENTES: 'en_pendientes',
    CON_ORDEN: 'con_orden',
    DESCARTADO: 'descartado',
};

export const ETIQUETA_ESTATUS = {
    [ESTATUS_PUNTO.EN_PENDIENTES]: 'En pendientes',
    [ESTATUS_PUNTO.CON_ORDEN]: 'Con orden',
    [ESTATUS_PUNTO.DESCARTADO]: 'Descartado',
};

// Los seis rubros del checklist del operador. El remolque es de la caja; el resto,
// del tractor: de ahí sale que la misma inspección se trabaje por dos lados.
export const RUBROS = [
    { clave: 'motor', etiqueta: 'Motor', tabla: 'cl_motor', unidad: UNIDAD.CAMION },
    { clave: 'exterior', etiqueta: 'Exterior', tabla: 'cl_exterior', unidad: UNIDAD.CAMION },
    { clave: 'neumaticos', etiqueta: 'Neumáticos', tabla: 'cl_neumaticos', unidad: UNIDAD.CAMION },
    { clave: 'cabina', etiqueta: 'Cabina', tabla: 'cl_cabina', unidad: UNIDAD.CAMION },
    { clave: 'otro', etiqueta: 'Otro', tabla: 'cl_otro', unidad: UNIDAD.CAMION },
    { clave: 'remolque', etiqueta: 'Remolque', tabla: 'cl_remolque', unidad: UNIDAD.CAJA },
];

// Lo que el operador escribe cuando no hay nada que reparar. Son 64 de cada 145 puntos
// que manda, así que esconderlos es la diferencia entre leer una lista de trabajo y
// leer una lista de "todo bien".
const SIN_FALLA = new Set([
    '', 'ok', 'okay', 'o k', 'todo ok', 'bien', 'todo bien', 'buen estado', 'en buen estado',
    'todo en orden', 'sin novedad', 'sin novedades', 'sin fallas', 'sin falla', 'correcto',
    'na', 'n a', 'ninguna', 'ninguno', 'nada', 'no aplica',
]);

const normalizar = (texto) => (texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[\s.,;:!¡¿?*\-_/]+/g, ' ')
    .trim();

export const esPuntoSinFalla = (texto) => SIN_FALLA.has(normalizar(texto));

const pedirMtto = async (op, campos = {}) => {
    const fd = new FormData();
    fd.append('op', op);
    Object.entries(campos).forEach(([clave, valor]) => {
        if (valor !== undefined && valor !== null) fd.append(clave, valor);
    });

    const res = await fetch(`${apiHost}/mtto.php`, { method: 'POST', body: fd });
    const result = await res.json();

    if (result.status !== 'success') {
        throw new Error(result.message || 'No se pudo completar la operación');
    }

    if (!op.startsWith('get')) invalidarInspecciones();

    return result;
};

const inspeccionesPorLado = {};

const invalidarInspecciones = () =>
    Object.values(inspeccionesPorLado).forEach(obtener => obtener.invalidar());

const pedirInspecciones = (lado) => {
    inspeccionesPorLado[lado] ??= conCache(
        () => pedirMtto('getInspecciones', { lado }),
        { vigenciaMs: VIGENCIA_INSPECCIONES_MS }
    );
    return inspeccionesPorLado[lado]();
};

// El conteo de «por atender» sale del servidor ya filtrado: `All_CL_Final` cuenta
// renglones, incluidos los «ok», y por eso una inspección con 3 cosas que hacer
// aparecía con 5.
export const obtenerInspeccionesDeLado = async (lado) => {
    // La nomenclatura la arma `All_CL_Final` en el servidor y no es reproducible desde
    // las columnas de `trips`. Se cruza desde ahí para que sea la misma que ve el resto
    // del sistema aunque cambie la regla.
    const result = await pedirInspecciones(lado);
    const filas = Array.isArray(result.inspecciones) ? result.inspecciones : [];
    const nomenclaturas = await nomenclaturasPara(filas);

    return filas.map(fila => ({
        ...fila,
        nomenclatura: nomenclaturas.get(String(fila.viaje_id)) || '',
    }));
};

export const obtenerInspeccionesPorAtender = async (lado) => {
    const result = await pedirInspecciones(lado);
    return (Array.isArray(result.inspecciones) ? result.inspecciones : [])
        .filter(fila => fila.estatus_lado !== 'completada').length;
};

const DIAS_DE_AVISO = 14;

export const obtenerAvisosDeInspecciones = async () => {
    const lados = [UNIDAD.CAMION, UNIDAD.CAJA];
    const respuestas = await Promise.all(lados.map(lado => pedirInspecciones(lado)));
    const nomenclaturas = await nomenclaturasPara(
        respuestas.flatMap(result => (Array.isArray(result.inspecciones) ? result.inspecciones : []))
    );
    const limite = dayjs().subtract(DIAS_DE_AVISO, 'day').format('YYYY-MM-DD');

    return respuestas.flatMap((result, indice) => {
        const lado = lados[indice];
        return (Array.isArray(result.inspecciones) ? result.inspecciones : [])
            .filter(fila => fila.estatus_lado !== 'completada' || (fila.fecha_creacion || '').slice(0, 10) >= limite)
            .map(fila => ({
                id: `inspeccion-${fila.cl_final_id}-${lado}`,
                tipo: 'inspeccion',
                lado,
                clFinalId: fila.cl_final_id,
                nomenclatura: nomenclaturas.get(String(fila.viaje_id)) || fila.trip_number || '',
                operador: fila.operador || '',
                unidad: (lado === UNIDAD.CAJA ? fila.no_caja : fila.no_camion) || '',
                created_at: fila.fecha_creacion,
            }));
    });
};

export const obtenerSuscriptoresInspeccion = async () => {
    const result = await pedirMtto('getSuscriptoresInspeccion');
    return Array.isArray(result.users) ? result.users : [];
};

export const obtenerDisponiblesInspeccion = async () => {
    const result = await pedirMtto('getDisponiblesInspeccion');
    return Array.isArray(result.users) ? result.users : [];
};

export const suscribirInspeccion = ({ userId, usuarioId }) =>
    pedirMtto('suscribirInspeccion', { user_id: userId, id_usuario: usuarioId });

export const desuscribirInspeccion = ({ userId }) =>
    pedirMtto('desuscribirInspeccion', { user_id: userId });

export const obtenerInspeccionesSinFallas = async () => {
    const result = await pedirMtto('getSinFallas');
    const filas = Array.isArray(result.inspecciones) ? result.inspecciones : [];
    const nomenclaturas = await nomenclaturasPara(filas);

    return filas.map(fila => ({
        ...fila,
        nomenclatura: nomenclaturas.get(String(fila.viaje_id)) || '',
        reporte: Array.isArray(fila.reporte) ? fila.reporte : [],
    }));
};

export const obtenerViajesSinInspeccion = async () => {
    const result = await pedirMtto('getSinInspeccion');
    return (Array.isArray(result.viajes) ? result.viajes : []).map(fila => ({
        ...fila,
        operador: (fila.operador || '').trim(),
        operador_2: (fila.operador_2 || '').trim(),
    }));
};

export const obtenerPuntos = async (viajeId, lado) => {
    const result = await pedirMtto('getPuntos', { viaje_id: viajeId, lado });
    return (Array.isArray(result.puntos) ? result.puntos : []).map(punto => ({
        ...punto,
        clave: `${punto.origen_tabla}-${punto.origen_id}`,
        origenTabla: punto.origen_tabla,
        origenId: Number(punto.origen_id),
        unidadTipo: punto.unidad_tipo,
    }));
};

export const resolverPuntos = ({ items, estatus, usuarioId }) =>
    pedirMtto('resolverPuntos', { items: JSON.stringify(items), estatus, id_usuario: usuarioId });

export const obtenerPendientes = async (unidadTipo) => {
    const result = await pedirMtto('getPendientes', { unidad_tipo: unidadTipo });
    const filas = Array.isArray(result.pendientes) ? result.pendientes : [];
    const nomenclaturas = await nomenclaturasPara(filas);

    return filas.map(fila => ({
        ...fila,
        nomenclatura: (fila.viaje_id && nomenclaturas.get(String(fila.viaje_id))) || '',
    }));
};

export const descartarPendientes = ({ ids, usuarioId }) =>
    pedirMtto('descartarPendientes', { ids: JSON.stringify(ids), id_usuario: usuarioId });

export const obtenerOrden = async (idOrden) => {
    const result = await pedirMtto('getOrden', { id_orden: idOrden });
    return { orden: result.orden, servicios: Array.isArray(result.servicios) ? result.servicios : [] };
};

export const obtenerOrigenesServicio = async () => {
    const result = await pedirMtto('getOrigenesServicio');
    const filas = Array.isArray(result.origenes) ? result.origenes : [];
    return new Map(filas.map(fila => [String(fila.id_servicio), fila.origen_servicio]));
};

export const eliminarOrden = ({ idOrden, usuarioId }) =>
    pedirMtto('eliminarOrden', { id_orden: idOrden, id_usuario: usuarioId });

export const crearPendienteManual = ({ unidadTipo, unidadId, descripcion, driverId, fechaReporte, usuarioId, claveEnvio }) =>
    pedirMtto('crearPendiente', {
        unidad_tipo: unidadTipo,
        unidad_id: unidadId,
        descripcion,
        driver_id: driverId || '',
        fecha_reporte: fechaReporte || '',
        id_usuario: usuarioId,
        clave_envio: claveEnvio,
    });

export const actualizarPendiente = ({ id, driverId, fechaReporte, usuarioId }) =>
    pedirMtto('actualizarPendiente', {
        id,
        driver_id: driverId || '',
        fecha_reporte: fechaReporte || '',
        id_usuario: usuarioId,
    });

export const crearOrden = ({ unidadTipo, unidadId, fecha, tipoCambio, servicios, usuarioId, claveEnvio }) =>
    pedirMtto('crearOrden', {
        unidad_tipo: unidadTipo,
        unidad_id: unidadId,
        fecha,
        tipo_cambio: tipoCambio || '',
        servicios: JSON.stringify(servicios),
        id_usuario: usuarioId,
        clave_envio: claveEnvio,
    });

export const crearOrdenDeGasto = ({ orden, conceptos, idGasto, usuarioId }) =>
    pedirMtto('crearOrden', {
        unidad_tipo: orden.unidadTipo,
        unidad_id: orden.unidadId,
        fecha: orden.fecha,
        tipo_cambio: '',
        servicios: JSON.stringify(serviciosDeOrden(orden, conceptos, idGasto)),
        id_gasto_origen: idGasto,
        clave_envio: orden.clave,
        id_usuario: usuarioId,
    });

export const obtenerOrdenesDeGastos = async () => {
    try {
        const result = await pedirMtto('getOrdenesDeGastos');
        return { disponible: Array.isArray(result.ligas), ordenes: mapaDeOrdenes(result.ligas) };
    } catch {
        return { disponible: false, ordenes: new Map() };
    }
};

export const ligarGastos = (ligas) => pedirMtto('ligarGasto', { ligas: JSON.stringify(ligas) });

// El tipo de gasto con el que entran las refacciones del taller. Lo pide
// `save_expense.php` por id, no por nombre.
export const TIPO_GASTO_MANTENIMIENTO = '3';

/**
 * Da de alta el gasto en el Administrador de Gastos, con sus comprobantes.
 *
 * Se usa el mismo endpoint que la pantalla de Nuevo Gasto para que el gasto nazca
 * idéntico a uno capturado a mano: misma moneda, mismo tipo de cambio, mismos
 * catálogos. Lo único que cambia es de dónde viene.
 */
export const crearGasto = async ({ gasto, usuarioId }) => {
    const esMexico = gasto.pais === 'MX';
    const total = gasto.conceptos.reduce(
        (suma, c) => suma + (Number(c.precio_unitario) || 0) * (Number(c.cantidad) || 0), 0);

    const fd = new FormData();
    if (gasto.factura) fd.append('factura_pdf_file', gasto.factura);
    if (gasto.ticket) fd.append('ticket_jpg_file', gasto.ticket);

    fd.append('generalData', JSON.stringify({
        fecha_gasto: gasto.fecha_gasto,
        fecha_ticket: gasto.fecha_ticket,
        pais: gasto.pais,
        moneda: esMexico ? 'MXN' : 'USD',
        monto_total: total,
        cantidad_original: Number(gasto.cantidad_original) || total,
        tipo_cambio: esMexico ? gasto.tipo_cambio : '',
        id_usuario: usuarioId,
    }));

    fd.append('detailsData', JSON.stringify(gasto.conceptos.map(concepto => ({
        id_tipo_gasto: TIPO_GASTO_MANTENIMIENTO,
        id_articulo: null,
        descripcion_articulo: concepto.descripcion.trim(),
        cantidad_articulo: Number(concepto.cantidad) || 0,
        precio_unitario: Number(concepto.precio_unitario) || 0,
        id_categoria_mantenimiento: concepto.categoria || null,
        id_subcategoria_mantenimiento: null,
    }))));

    // La orden ya no consume del inventario, así que su gasto tampoco lo alimenta: sin
    // esto, cada refacción comprada entraría como stock que nada vuelve a descontar.
    fd.append('omitir_inventario', '1');
    if (gasto.clave) fd.append('clave_envio', gasto.clave);
    fd.append('op', 'Alta');

    const res = await fetch(`${apiHost}/save_expense.php`, { method: 'POST', body: fd });
    const result = await res.json();

    if (result.status !== 'success') {
        throw new Error(result.message || 'No se pudo crear el gasto');
    }

    return result;
};

export const completarLado = ({ clFinalId, viajeId, lado, usuarioId }) =>
    pedirMtto('completarLado', { cl_final_id: clFinalId, viaje_id: viajeId, lado, id_usuario: usuarioId });

const pedirFormularios = async (op, campos = {}) => {
    const cuerpo = Object.entries({ op, ...campos })
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v ?? '')}`)
        .join('&');

    const res = await fetch(`${apiHost}/formularios.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: cuerpo,
    });
    const result = await res.json();

    if (result.status !== 'success' && result.status !== undefined && result.status !== 'ok') {
        throw new Error(result.message || 'No se pudo consultar la inspección');
    }

    return result;
};

export const obtenerInspecciones = conCache(async () => {
    const result = await pedirFormularios('All_CL_Final');
    return Array.isArray(result.row) ? result.row : [];
}, { vigenciaMs: VIGENCIA_CATALOGO_MS });

const mapaDeNomenclaturas = conCache(async () => {
    const catalogo = await obtenerInspecciones().catch(() => []);
    return new Map(catalogo.map(fila => [String(fila.viaje_id), fila.nomenclatura]));
}, { vigenciaMs: VIGENCIA_CATALOGO_MS });

const invalidarMapa = mapaDeNomenclaturas.invalidar;
mapaDeNomenclaturas.invalidar = () => {
    obtenerInspecciones.invalidar();
    invalidarMapa();
};

const completarNomenclaturas = crearCompletador(mapaDeNomenclaturas);

const nomenclaturasPara = (filas) =>
    completarNomenclaturas(filas.map(fila => fila.viaje_id).filter(Boolean));

export const invalidarNomenclaturas = () => mapaDeNomenclaturas.invalidar();

export const obtenerDetalle = (viajeId) => pedirFormularios('collapse_CL_Final', { trip_id: viajeId });

/**
 * Los puntos de una inspección, ya sin el ruido y con su rubro y unidad resueltos.
 */
export const puntosDeDetalle = (detalle) => {
    if (!detalle) return [];

    return RUBROS.flatMap(rubro => (detalle[rubro.clave] || [])
        .filter(fila => !esPuntoSinFalla(fila.contenido))
        .map(fila => ({
            clave: `${rubro.tabla}-${fila.id}`,
            categoria: rubro.etiqueta,
            rubro: rubro.clave,
            origenTabla: rubro.tabla,
            origenId: Number(fila.id),
            texto: (fila.contenido || '').trim(),
            unidadTipo: rubro.unidad,
            fecha: fila.fecha,
        })));
};

export const puntosDeUnidad = (puntos, unidadTipo) => puntos.filter(p => p.unidadTipo === unidadTipo);

export const agruparPorRubro = (puntos) => RUBROS
    .map(rubro => ({ ...rubro, puntos: puntos.filter(p => p.rubro === rubro.clave) }))
    .filter(rubro => rubro.puntos.length > 0);
