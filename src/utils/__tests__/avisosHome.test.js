import { describe, it, expect } from 'vitest';
import { agruparAvisosPorFamilia, familiaDeTipo } from '../avisosHome';

const aviso = (id, tipo, leida = false) => ({ id, tipo, leida });

describe('familiaDeTipo', () => {
  it('ubica cada tipo en su familia del Administrador de notificaciones', () => {
    expect(familiaDeTipo('bl').id).toBe('viajes');
    expect(familiaDeTipo('despacho').id).toBe('viajes');
    expect(familiaDeTipo('inspeccion').id).toBe('reparaciones');
    expect(familiaDeTipo('doc_semanal').id).toBe('documentos');
  });
  it('un tipo desconocido cae en Otros avisos', () => {
    expect(familiaDeTipo('nuevo').id).toBe('otros');
  });
});

describe('agruparAvisosPorFamilia', () => {
  const avisos = [
    aviso(1, 'despacho'),
    aviso(2, 'bl', true),
    aviso(3, 'diesel'),
    aviso(4, 'bl'),
    aviso(5, 'nuevo'),
    aviso(6, 'doc_vencido', true),
  ];

  it('junta los tipos de una familia en el orden de la familia', () => {
    const [viajes] = agruparAvisosPorFamilia(avisos);
    expect(viajes.id).toBe('viajes');
    expect(viajes.grupos.map((g) => g.tipo)).toEqual(['bl', 'despacho']);
    expect(viajes.grupos[0].avisos.map((a) => a.id)).toEqual([2, 4]);
  });
  it('cuenta el total y los sin leer de la familia', () => {
    const [viajes] = agruparAvisosPorFamilia(avisos);
    expect(viajes.total).toBe(3);
    expect(viajes.sinLeer).toBe(2);
  });
  it('omite las familias sin avisos y deja Otros al final', () => {
    expect(agruparAvisosPorFamilia(avisos).map((f) => f.id)).toEqual(['viajes', 'diesel', 'documentos', 'otros']);
  });
  it('sin avisos no hay familias', () => {
    expect(agruparAvisosPorFamilia([])).toEqual([]);
    expect(agruparAvisosPorFamilia()).toEqual([]);
  });
});
