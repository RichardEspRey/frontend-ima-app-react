import { menuItemsConfig } from '../../shared/config/menuConfig';

const DETALLES = [
  [/^\/edit-trip/, 'Administrador de viajes', 'Editar viaje'],
  [/^\/CrearViaje/, 'Administrador de viajes', 'Crear viaje'],
  [/^\/ResumenTrip/, 'Administrador de viajes', 'Resumen del viaje'],
  [/^\/estatus-cajas/, 'Administrador de viajes', 'Estatus de cajas'],
  [/^\/(drivers|editor-drivers)/, 'Conductores', 'Expediente'],
  [/^\/(trucks|editor-trucks)/, 'Camiones', 'Expediente'],
  [/^\/(trailers|editor-trailers|edit-trailer)/, 'Cajas', 'Expediente'],
  [/^\/(detalle|editor)-diesel/, 'Gastos de diesel', 'Detalle'],
  [/^\/(detalle|editor)-gastos/, 'Gastos de viajes', 'Detalle'],
  [/^\/edit-expense/, 'Administrador de gastos', 'Editar gasto'],
  [/^\/(new-service-order|editar-orden)/, 'Correctivos', 'Orden de servicio'],
  [/^\/registros-afinaciones/, 'Preventivos', 'Historial'],
  [/^\/autonomia/, 'Preventivos', 'Autonomías'],
  [/^\/ticketPayment/, 'Pagos', 'Ticket de pago'],
  [/^\/millasDriversTable/, 'Pagos', 'Millas por operador'],
  [/^\/personal/, 'Nómina', 'Personal'],
  [/^\/detalle-pago/, 'Nómina', 'Detalle de pago'],
];

const SUELTAS = {
  '/ResiduoTrip': 'Residuos de viajes',
  '/perfil': 'Mi perfil',
  '/access-manager': 'Gestor de accesos',
  '/notifications-manager': 'Notificaciones',
  '/estatus-unidades': 'Estatus de unidades',
  '/road-repairs': 'Reparaciones en ruta',
  '/inspecciones': 'Inspecciones',
};

const buscar = (coincide) => {
  for (const item of menuItemsConfig) {
    if (item.route && coincide(item)) return [{ nombre: item.name, ruta: item.route }];
    const sub = item.subItems?.find((s) => s.route && coincide(s));
    if (sub) return [{ nombre: item.name }, { nombre: sub.name, ruta: sub.route }];
  }
  return null;
};

/**
 * La ruta que se muestra en el encabezado para una dirección de la app.
 *
 * Los nombres salen del menú, así que una pantalla nueva del menú ya tiene la suya.
 * Las pantallas de detalle, que no están en el menú, se declaran en `DETALLES`.
 *
 * @param {string} pathname La dirección actual.
 * @returns {Array.<{nombre: string, ruta: (string|undefined)}>} Los tramos, del módulo a la pantalla.
 */
export const migasDe = (pathname) => {
  const detalle = DETALLES.find(([patron]) => patron.test(pathname));
  if (detalle) return [...(buscar((i) => i.name === detalle[1]) ?? []), { nombre: detalle[2] }];
  const directa = buscar((i) => i.route === pathname);
  if (directa) return directa;
  return SUELTAS[pathname] ? [{ nombre: SUELTAS[pathname] }] : [];
};
