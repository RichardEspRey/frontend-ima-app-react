import { describe, it, expect } from 'vitest';
import { antiguedad, fechaLarga, gestionaAccesos, iniciales, nombreDeRol, permisosEncendidos, seccionesConAcceso } from '../perfil';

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

describe('nombreDeRol', () => {
  it('Admin se ve como Administrador y Administrativo como Usuario', () => {
    expect(nombreDeRol('Admin')).toBe('Administrador');
    expect(nombreDeRol('admin')).toBe('Administrador');
    expect(nombreDeRol('Administrativo')).toBe('Usuario');
  });

  it('los operadores se ven como Operador', () => {
    expect(nombreDeRol('Driver')).toBe('Operador');
  });

  it('quien entra al Gestor de accesos también es Administrador', () => {
    expect(nombreDeRol('Administrativo', { gestionaAccesos: true })).toBe('Administrador');
    expect(nombreDeRol('Administrativo', { gestionaAccesos: false })).toBe('Usuario');
  });

  it('un operador sigue siendo Operador aunque tenga el permiso', () => {
    expect(nombreDeRol('Driver', { gestionaAccesos: true })).toBe('Operador');
  });

  it('sin tipo o con uno desconocido es Usuario', () => {
    expect(nombreDeRol(undefined)).toBe('Usuario');
    expect(nombreDeRol('dev')).toBe('Usuario');
  });
});

describe('fechaLarga', () => {
  it('escribe la fecha en español sin correrla por la zona horaria', () => {
    expect(fechaLarga('2024-03-01')).toBe('1 de marzo de 2024');
    expect(fechaLarga('2025-12-31')).toBe('31 de diciembre de 2025');
  });

  it('sin fecha o con basura no inventa nada', () => {
    expect(fechaLarga(null)).toBeNull();
    expect(fechaLarga('0000-00-00')).toBeNull();
    expect(fechaLarga('mañana')).toBeNull();
  });
});

describe('antiguedad', () => {
  const hoy = new Date(2026, 11, 17);

  it('cuenta años y meses cumplidos', () => {
    expect(antiguedad('2024-03-01', hoy)).toBe('2 años y 9 meses');
    expect(antiguedad('2025-12-17', hoy)).toBe('1 año');
    expect(antiguedad('2026-11-17', hoy)).toBe('1 mes');
  });

  it('el mes no cuenta hasta cumplirse el día', () => {
    expect(antiguedad('2026-11-18', hoy)).toBe('Menos de un mes');
    expect(antiguedad('2025-12-18', hoy)).toBe('11 meses');
  });

  it('una fecha futura o vacía no da antigüedad', () => {
    expect(antiguedad('2027-01-01', hoy)).toBeNull();
    expect(antiguedad('', hoy)).toBeNull();
  });
});

describe('gestionaAccesos', () => {
  it('acepta lo que manda PHP y lo que guarda la sesión', () => {
    expect(gestionaAccesos(true)).toBe(true);
    expect(gestionaAccesos('1')).toBe(true);
    expect(gestionaAccesos(1)).toBe(true);
    expect(gestionaAccesos('0')).toBe(false);
    expect(gestionaAccesos(undefined)).toBe(false);
  });
});
