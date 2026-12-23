import { describe, expect, it } from 'vitest';
import { buscarPantallas, menuPara, pantallasPara, rutaDeMenu } from '../menuPermitido';

const nombres = (lista) => lista.map((i) => i.name ?? i.nombre);

describe('menuPara', () => {
  it('sin permisos no muestra nada', () => {
    expect(menuPara({ permisos: {} })).toEqual([]);
  });

  it('administración ve todo menos lo que exige permiso propio', () => {
    const menu = nombres(menuPara({ esAdmin: true, permisos: {} }));
    expect(menu).toContain('Viajes');
    expect(menu).toContain('Gestor de accesos');
    expect(menu).not.toContain('Bitácora');
    expect(menu).not.toContain('Editar metas de KPIs');
  });

  it('una sección aparece con un solo subpermiso y solo con ese renglón', () => {
    const menu = menuPara({ permisos: { gastos_diesel: true } });
    expect(nombres(menu)).toEqual(['Gastos']);
    expect(nombres(menu[0].subItems)).toEqual(['Gastos de diesel']);
  });

  it('una sección apagada no aparece aunque tenga subpermisos', () => {
    expect(menuPara({ permisos: { gastos: false, gastos_diesel: true } })).toEqual([]);
  });

  it('el gestor de accesos también se abre con el permiso de solo Drivers', () => {
    expect(nombres(menuPara({ permisos: { gestor_accesos_drivers: true } }))).toEqual(['Gestor de accesos']);
  });
});

describe('llantas', () => {
  it('se ve con su permiso y se encuentra también como neumáticos', () => {
    expect(nombres(menuPara({ permisos: { mant_llantas: true } })[0].subItems)).toEqual(['Llantas']);
    expect(nombres(buscarPantallas(pantallasPara({ esAdmin: true, permisos: {} }), 'neumáticos'))).toEqual(['Llantas']);
  });
});

describe('rutaDeMenu', () => {
  it('un detalle marca la pantalla de la que cuelga', () => {
    expect(rutaDeMenu('/edit-trip/12')).toBe('/admin-trips');
    expect(rutaDeMenu('/editor-diesel/1/12')).toBe('/admin-diesel');
  });

  it('una pantalla del menú se marca a sí misma', () => {
    expect(rutaDeMenu('/admin-diesel')).toBe('/admin-diesel');
  });
});

describe('buscador de pantallas', () => {
  const todas = pantallasPara({ esAdmin: true, permisos: {} });

  it('solo ofrece pantallas permitidas y siempre el perfil', () => {
    expect(nombres(pantallasPara({ permisos: { gastos_diesel: true } }))).toEqual(['Gastos de diesel', 'Mi perfil']);
  });

  it('no ofrece crear viaje sin permiso', () => {
    expect(nombres(pantallasPara({ permisos: { viajes_admin: true } }))).toEqual(['Administrador de viajes', 'Estatus de cajas', 'Mi perfil']);
  });

  it('ignora acentos y pone primero lo que empieza igual', () => {
    expect(nombres(buscarPantallas(todas, 'nomina'))[0]).toBe('Nómina');
    expect(nombres(buscarPantallas(todas, 'gastos'))[0]).toBe('Gastos de diesel');
  });

  it('encuentra por la palabra que usa la oficina', () => {
    expect(nombres(buscarPantallas(todas, 'invoice'))).toEqual(['Ventas']);
    expect(nombres(buscarPantallas(todas, 'drivers'))).toContain('Conductores');
  });

  it('sin coincidencias devuelve una lista vacía', () => {
    expect(buscarPantallas(todas, 'zzz')).toEqual([]);
  });
});
