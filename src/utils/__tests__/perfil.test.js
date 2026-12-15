import { describe, it, expect } from 'vitest';
import { iniciales, permisosEncendidos, seccionesConAcceso } from '../perfil';

const MENU = [
  { name: 'Inicio', featureKey: 'inicio', route: '/home' },
  { name: 'Bitácora', featureKey: 'bitacora_ver', route: '/bitacora' },
  {
    name: 'Viajes',
    featureKey: 'viajes',
    subItems: [
      { name: 'Administrador', featureKey: 'viajes_admin', route: '/trips' },
      { name: 'Oculto', featureKey: 'viajes_oculto', route: '/x', hideInSidebar: true },
      { name: 'Cotizar', featureKey: 'viajes_cotizar', route: '/cotizar' },
    ],
  },
];

describe('iniciales', () => {
  it('toma las dos primeras palabras', () => {
    expect(iniciales('richard ramos garza')).toBe('RR');
    expect(iniciales('')).toBe('?');
  });
});

describe('seccionesConAcceso', () => {
  it('lista lo que la persona tiene prendido y entra a la primera parte de cada sección', () => {
    const secciones = seccionesConAcceso(MENU, { inicio: true, viajes_cotizar: true }, false);
    expect(secciones).toEqual([
      { nombre: 'Inicio', ruta: '/home', partes: [] },
      { nombre: 'Viajes', ruta: '/cotizar', partes: ['Cotizar'] },
    ]);
  });
  it('un admin ve todo menos lo que pide permiso aparte y lo oculto', () => {
    const secciones = seccionesConAcceso(MENU, {}, true, new Set(['bitacora_ver']));
    expect(secciones.map((s) => s.nombre)).toEqual(['Inicio', 'Viajes']);
    expect(secciones[1].partes).toEqual(['Administrador', 'Cotizar']);
  });
});

describe('permisosEncendidos', () => {
  it('cuenta solo los prendidos', () => {
    expect(permisosEncendidos({ a: true, b: false, c: true })).toBe(2);
    expect(permisosEncendidos(null)).toBe(0);
  });
});
