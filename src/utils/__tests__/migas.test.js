import { describe, expect, it } from 'vitest';
import { migasDe } from '../migas';

const nombres = (ruta) => migasDe(ruta).map((m) => m.nombre);

describe('migasDe', () => {
  it('muestra sección y pantalla para una ruta del menú', () => {
    expect(nombres('/admin-trips')).toEqual(['Viajes', 'Administrador de viajes']);
  });

  it('una pantalla sin sección se muestra sola', () => {
    expect(nombres('/home')).toEqual(['Inicio']);
  });

  it('un detalle cuelga de su pantalla y esa pantalla se puede abrir', () => {
    const migas = migasDe('/edit-trip/123');
    expect(migas.map((m) => m.nombre)).toEqual(['Viajes', 'Administrador de viajes', 'Editar viaje']);
    expect(migas[1].ruta).toBe('/admin-trips');
    expect(migas[2].ruta).toBeUndefined();
  });

  it('una ruta desconocida no muestra nada', () => {
    expect(migasDe('/no-existe')).toEqual([]);
  });
});
