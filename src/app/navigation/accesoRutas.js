import { SOLO_CON_PERMISO, menuItemsConfig } from '../../shared/config/menuConfig';

const VIAJES = ['viajes_admin'];
const ORDENES = ['mant_inspeccion_final', 'mant_ordenes_servicio', 'mant_inventario', 'gastos_admin_general'];
const PAGOS = ['finanzas_pagos'];
const NOMINA = ['finanzas_nomina'];

/**
 * Pantallas que no están en el menú y los permisos que las abren; basta con uno.
 *
 * Algunas aceptan el permiso de otro módulo a propósito: una orden de servicio se abre
 * desde Gastos y un viaje se crea desde Programación.
 */
const DETALLES = [
  [/^\/(ImaAdmin|ImaScreen)$/i, ['ima_documentos']],
  [/^\/(drivers|editor-drivers\/.+)$/i, ['ima_conductores']],
  [/^\/(trucks|editor-trucks\/.+)$/i, ['ima_camiones']],
  [/^\/(trailers|editor-trailers\/.+|edit-trailer\/.+)$/i, ['ima_cajas']],
  [/^\/(edit-trip|edit-trip-complete|edit-trip-upcoming|ResumenTrip)\/.+$/i, VIAJES],
  [/^\/CrearViaje$/i, ['viajes_crear', 'viajes_tab_programacion']],
  [/^\/(trips|trips-new)$/i, ['viajes_crear']],
  [/^\/(detalle|editor)-diesel\/.+$/i, ['gastos_diesel']],
  [/^\/(detalle|editor)-gastos\/.+$/i, ['gastos_viajes']],
  [/^\/edit-expense\/.+$/i, ['gastos_admin_general']],
  [/^\/(admin-service-order|new-service-order|view-inventory|editar-orden\/.+)$/i, ORDENES],
  [/^\/(estatus-unidades|road-repairs|inspecciones)$/i, ['mant_inspeccion_final', 'mant_ordenes_servicio']],
  [/^\/registros-afinaciones$/i, ['mant_afinaciones']],
  [/^\/(millasDriversTable|ticketPayment\/.+)$/i, PAGOS],
  [/^\/(personal|detalle-pago\/.+)$/i, NOMINA],
  [/^\/ResiduoTrip$/i, ['finanzas_ventas', 'finanzas_margen']],
];

const DEL_MENU = new Map(
  menuItemsConfig
    .flatMap((item) => [item, ...(item.subItems ?? [])])
    .filter((item) => item.route && item.route !== '/home')
    .map((item) => [item.route.toLowerCase(), item.featureKey])
);

/**
 * Los permisos que abren una pantalla.
 *
 * @param {string} pathname La ruta.
 * @returns {?Array.<string>} Las claves, basta con una; `null` si está abierta a todos.
 */
export const permisosDeRuta = (pathname) => {
  const ruta = String(pathname || '').replace(/(.)\/+$/, '$1');
  const detalle = DETALLES.find(([patron]) => patron.test(ruta));
  if (detalle) return detalle[1];
  const delMenu = DEL_MENU.get(ruta.toLowerCase());
  return delMenu ? [delMenu] : null;
};

/**
 * Si una persona puede abrir una pantalla. Ordena el uso de la app; no es seguridad: la
 * autorización real le toca al servidor.
 *
 * @param {string} pathname La ruta.
 * @param {object} [acceso] Lo que se sabe de la persona.
 * @param {boolean} [acceso.esAdmin] Si es de tipo Admin.
 * @param {object} [acceso.permisos] Sus permisos, por clave.
 * @returns {boolean} Si puede entrar.
 */
export const puedeVerRuta = (pathname, { esAdmin = false, permisos = {} } = {}) => {
  const requeridos = permisosDeRuta(pathname);
  if (!requeridos) return true;
  if (esAdmin && !requeridos.some((permiso) => SOLO_CON_PERMISO.has(permiso))) return true;
  return requeridos.some((permiso) => permisos?.[permiso] === true);
};
