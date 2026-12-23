import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { menuItemsConfig } from '../../../shared/config/menuConfig';
import { pantallasPara } from '../../layout/menuPermitido';
import { permisosDeRuta, puedeVerRuta } from '../accesoRutas';

const ABIERTAS = ['/', '/home', '/login', '/perfil', '/estatus-cajas', '/access-manager', '/notifications-manager'];

describe('acceso a pantallas', () => {
  it('toda ruta del enrutador pide un permiso o está abierta a propósito', () => {
    const codigo = fs.readFileSync('src/app/navigation/AppRouter.jsx', 'utf8');
    const rutas = [...codigo.matchAll(/<Route path=["']([^"']+)["']/g)].map((m) => m[1]).filter((r) => r !== '*');
    expect(rutas.length).toBeGreaterThan(40);
    const sinPermiso = rutas.filter((r) => !permisosDeRuta(r.replace(/:\w+/g, '7')));
    expect(sinPermiso.filter((r) => !ABIERTAS.includes(r))).toEqual([]);
  });

  it('todo lo que aparece en el menú o el buscador se puede abrir', () => {
    const claves = menuItemsConfig.flatMap((i) => [i, ...(i.subItems ?? [])]).map((i) => i.featureKey);
    claves.forEach((clave) => {
      const seccion = menuItemsConfig.find((i) => i.subItems?.some((s) => s.featureKey === clave));
      const permisos = { [clave]: true, ...(seccion ? { [seccion.featureKey]: true } : {}) };
      pantallasPara({ permisos }).forEach((p) => expect([p.ruta, puedeVerRuta(p.ruta, { permisos })]).toEqual([p.ruta, true]));
    });
    pantallasPara({ esAdmin: true, permisos: {} }).forEach((p) => expect(puedeVerRuta(p.ruta, { esAdmin: true, permisos: {} })).toBe(true));
  });

  it('sin el permiso no se entra, tampoco a los detalles ni cambiando mayúsculas', () => {
    ['/nomina', '/NOMINA/', '/detalle-pago/4', '/edit-trip/9', '/margen', '/ifta'].forEach((ruta) =>
      expect(puedeVerRuta(ruta, { permisos: { gastos_diesel: true } })).toBe(false));
  });

  it('respeta los pasos que cruzan de un módulo a otro', () => {
    expect(puedeVerRuta('/editar-orden/5', { permisos: { gastos_admin_general: true } })).toBe(true);
    expect(puedeVerRuta('/CrearViaje', { permisos: { viajes_tab_programacion: true } })).toBe(true);
  });

  it('la Bitácora exige su permiso también a un administrador', () => {
    expect(puedeVerRuta('/bitacora', { esAdmin: true, permisos: {} })).toBe(false);
    expect(puedeVerRuta('/nomina', { esAdmin: true, permisos: {} })).toBe(true);
  });
});
