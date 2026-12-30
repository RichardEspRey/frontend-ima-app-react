import { menuItemsConfig } from '../config/menuConfig';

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
  '/trips': 'Alta de viaje',
  '/trips-new': 'Alta de viaje',
  '/ResiduoTrip': 'Residuos de viajes',
  '/ImaAdmin': 'Documentos de IMA',
  '/ImaScreen': 'Documentos de IMA',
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

export const migasDe = (pathname) => {
  const detalle = DETALLES.find(([patron]) => patron.test(pathname));
  if (detalle) return [...(buscar((i) => i.name === detalle[1]) ?? []), { nombre: detalle[2] }];
  const directa = buscar((i) => i.route === pathname);
  if (directa) return directa;
  return SUELTAS[pathname] ? [{ nombre: SUELTAS[pathname] }] : [];
};
