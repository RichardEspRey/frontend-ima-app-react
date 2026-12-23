import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NOVEDADES } from '../../config/novedades';
import { compararVersiones, marcarVista, novedadesPendientes, versionVista } from '../novedades';

const NOTAS = [{ version: '1.6.8' }, { version: '1.7.0' }, { version: '1.6.10' }];
const versiones = (lista) => lista.map((n) => n.version);

describe('novedades', () => {
  beforeEach(() => {
    const datos = new Map();
    vi.stubGlobal('localStorage', { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) });
  });

  it('compara por número y no por texto', () => {
    expect(compararVersiones('1.6.10', '1.6.9')).toBe(1);
    expect(compararVersiones('1.7', '1.7.0')).toBe(0);
    expect(compararVersiones('1.6.7', '1.7.0')).toBe(-1);
  });

  it('no anuncia lo que todavía no está instalado', () => {
    expect(novedadesPendientes(NOTAS, { instalada: '1.6.7', vista: null })).toEqual([]);
  });

  it('la primera vez enseña solo la más reciente', () => {
    expect(versiones(novedadesPendientes(NOTAS, { instalada: '1.6.10', vista: null }))).toEqual(['1.6.10']);
  });

  it('si se saltó versiones, las enseña todas, la más nueva primero', () => {
    expect(versiones(novedadesPendientes(NOTAS, { instalada: '1.7.0', vista: '1.6.8' }))).toEqual(['1.7.0', '1.6.10']);
  });

  it('una vez vistas no se repiten, y cada persona lleva su cuenta', () => {
    marcarVista(7, '1.7.0');
    expect(versionVista(7)).toBe('1.7.0');
    expect(versionVista(8)).toBeNull();
    expect(novedadesPendientes(NOTAS, { instalada: '1.7.0', vista: versionVista(7) })).toEqual([]);
  });

  it('las notas escritas están completas y sin versiones repetidas', () => {
    expect(new Set(versiones(NOVEDADES)).size).toBe(NOVEDADES.length);
    NOVEDADES.forEach((nota) => {
      expect(nota.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(nota.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(nota.cambios.every((c) => c.titulo && c.texto)).toBe(true);
    });
  });
});
