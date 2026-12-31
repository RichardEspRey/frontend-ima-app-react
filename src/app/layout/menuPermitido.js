import { GESTOR_ACCESOS_DRIVERS, SOLO_CON_PERMISO, menuItemsConfig } from '../../shared/config/menuConfig';
import { migasDe } from './migas';
import { normalizarTexto } from '../../shared/lib/texto';

/** La entrada del Gestor de accesos, que no va en `menuItemsConfig`. */
export const GESTOR_DE_ACCESOS = { name: 'Gestor de accesos', route: '/access-manager' };

const SECCIONES = [...menuItemsConfig, GESTOR_DE_ACCESOS];

/**
 * El menú que le toca a una persona según sus permisos.
 *
 * @param {object} [acceso] Con qué entra.
 * @param {boolean} [acceso.esAdmin] Si su rol ve todo.
 * @param {object} [acceso.permisos] Sus permisos, por clave.
 * @returns {Array.<object>} Las secciones visibles, con solo sus opciones permitidas.
 */
export const menuPara = ({ esAdmin = false, permisos = {} } = {}) => {
  const seccionPermitida = (item, subsVisibles = true) => {
    if (item.name === GESTOR_DE_ACCESOS.name) return esAdmin || permisos[GESTOR_ACCESOS_DRIVERS.featureKey] === true;
    if (SOLO_CON_PERMISO.has(item.featureKey)) return permisos[item.featureKey] === true;
    if (esAdmin) return true;
    const propio = permisos[item.featureKey ?? item.name];
    if (propio !== undefined) return propio;
    return item.subItems?.length > 0 ? subsVisibles : false;
  };

  return SECCIONES.reduce((lista, item) => {
    if (item.hideInSidebar) return lista;
    if (item.subItems?.length > 0) {
      const subItems = item.subItems.filter((sub) => !sub.hideInSidebar && (esAdmin || permisos[sub.featureKey ?? sub.name] === true));
      if (subItems.length > 0 && seccionPermitida(item)) lista.push({ ...item, subItems });
      return lista;
    }
    if (seccionPermitida(item)) lista.push(item);
    return lista;
  }, []);
};

/**
 * La opción del menú que corresponde a una pantalla: un detalle marca aquella de la
 * que cuelga.
 *
 * @param {string} pathname La ruta actual.
 * @returns {string} La ruta de la opción.
 */
export const rutaDeMenu = (pathname) => {
  const migas = migasDe(pathname);
  return [...migas].reverse().find((miga) => miga.ruta)?.ruta ?? pathname;
};

/** Otras palabras con las que la oficina busca cada pantalla. */
const TAMBIEN = {
  '/home': 'notificaciones avisos indicadores politicas',
  '/tracking': 'rastreo gps ubicacion unidades tracking',
  '/reports': 'reportes financieros facturacion cobranza',
  '/ima-manager': 'requisitos ima express',
  '/admin-drivers': 'operadores choferes drivers licencia visa',
  '/admin-trucks': 'trucks unidades placas',
  '/admin-trailers': 'trailers remolques placas fianza',
  '/admin-gastos-generales': 'expenses nuevo gasto facturas tickets',
  '/admin-diesel': 'combustible fleet one galones',
  '/admin-gastos': 'casetas comida peaje viaticos',
  '/mantenimiento': 'reparaciones inspecciones fallas ordenes de servicio taller',
  '/autonomia': 'mpg rendimiento diesel',
  '/afinaciones': 'afinaciones aceite millas odometro',
  '/llantas': 'neumaticos tires ejes yoyos desgaste cambio',
  '/cotizador': 'cotizacion tarifa rate millas',
  '/admin-trips': 'trips despacho en ruta finalizados up coming programacion',
  '/safety': 'documentacion cumplimiento inspecciones',
  '/Ifta': 'millas galones estados impuestos',
  '/nomina': 'sueldos personal semanas',
  '/paymentDrivers': 'pago a operadores drivers ticket',
  '/finanzas': 'cobrar invoice facturas rts administrador de finanzas',
  '/margen': 'utilidad ganancia broker',
  '/bitacora': 'auditoria cambios historial',
  '/kpis': 'metas indicadores',
  '/access-manager': 'usuarios permisos equipos',
};

/**
 * Las pantallas que una persona puede abrir desde el buscador.
 *
 * @param {object} [acceso] Lo mismo que recibe `menuPara`.
 * @returns {Array.<{nombre: string, seccion: (string|null), ruta: string}>} Las pantallas.
 */
export const pantallasPara = (acceso) => {
  const pantallas = menuPara(acceso).flatMap((item) => (item.subItems
    ? item.subItems.map((sub) => ({ nombre: sub.name, seccion: item.name, ruta: sub.route }))
    : [{ nombre: item.name, seccion: null, ruta: item.route }]));
  const viajes = pantallas.findIndex((p) => p.ruta === '/admin-trips');
  if (viajes >= 0) {
    pantallas.splice(
      viajes + 1, 0,
      ...(acceso?.esAdmin || acceso?.permisos?.viajes_crear ? [{ nombre: 'Crear viaje', seccion: 'Viajes', ruta: '/CrearViaje' }] : []),
      { nombre: 'Estatus de cajas', seccion: 'Viajes', ruta: '/estatus-cajas' }
    );
  }
  if (acceso?.esAdmin || acceso?.permisos?.mant_autonomias) {
    const preventivos = pantallas.findIndex((p) => p.ruta === '/afinaciones');
    pantallas.splice(preventivos >= 0 ? preventivos + 1 : pantallas.length, 0, { nombre: 'Autonomías', seccion: 'Mantenimientos', ruta: '/autonomia' });
  }
  return [...pantallas, { nombre: 'Mi perfil', seccion: null, ruta: '/perfil' }]
    .filter((p) => p.ruta);
};

/**
 * Filtra las pantallas por lo escrito, sin distinguir acentos ni mayúsculas. Primero
 * van las que empiezan igual y al final las que solo coinciden por otra palabra.
 *
 * @param {Array.<object>} pantallas Las que devuelve `pantallasPara`.
 * @param {string} texto Lo escrito.
 * @returns {Array.<object>} Las que coinciden.
 */
export const buscarPantallas = (pantallas, texto) => {
  const palabras = normalizarTexto(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return pantallas;
  return pantallas
    .map((pantalla, orden) => {
      const nombre = normalizarTexto(pantalla.nombre);
      const resto = `${normalizarTexto(pantalla.seccion ?? '')} ${TAMBIEN[pantalla.ruta] ?? ''}`;
      if (!palabras.every((p) => nombre.includes(p) || resto.includes(p))) return null;
      const peso = nombre.startsWith(palabras[0]) ? 0 : nombre.includes(palabras[0]) ? 1 : 2;
      return { pantalla, peso, orden };
    })
    .filter(Boolean)
    .sort((a, b) => a.peso - b.peso || a.orden - b.orden)
    .map((r) => r.pantalla);
};
