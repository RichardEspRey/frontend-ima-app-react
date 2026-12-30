import { describe, it, expect } from 'vitest';
import { extensionDe, planDeEvidencias, problemaDeArchivo, separarArchivos, textoDeCambios } from '../evidencias';

const archivo = (name, mb = 1) => ({ name, size: mb * 1024 * 1024 });

describe('archivos de evidencia', () => {
  it('lee la extensión sin importar mayúsculas', () => {
    expect(extensionDe('Ticket.JPEG')).toBe('jpeg');
    expect(extensionDe('sin-extension')).toBe('');
  });

  it('acepta fotos y PDF y rechaza lo demás', () => {
    expect(problemaDeArchivo(archivo('foto.jpg'))).toBeNull();
    expect(problemaDeArchivo(archivo('ticket.pdf'))).toBeNull();
    expect(problemaDeArchivo(archivo('hoja.xlsx'))).toMatch(/solo se aceptan/);
  });

  it('rechaza archivos de más de 10 MB', () => {
    expect(problemaDeArchivo(archivo('grande.jpg', 11))).toMatch(/más de 10 MB/);
  });

  it('separa los aceptados de los rechazados con su motivo', () => {
    const { aceptados, rechazados } = separarArchivos([archivo('a.png'), archivo('b.doc')]);
    expect(aceptados.map((a) => a.name)).toEqual(['a.png']);
    expect(rechazados).toHaveLength(1);
  });
});

describe('planDeEvidencias', () => {
  const tickets = [{ id: '5125' }, { id: '5126' }, { id: '5127' }];

  it('sin cambios no hace nada', () => {
    expect(planDeEvidencias({ tickets })).toEqual({ borrar: [], subir: [], quedan: 3, hayCambios: false });
  });

  it('quitar uno y reemplazar otro: borra dos y sube uno', () => {
    const nuevo = archivo('nuevo.jpg');
    const plan = planDeEvidencias({ tickets, quitados: ['5125', 5126], nuevos: [{ archivo: nuevo, reemplazaA: '5126' }] });
    expect(plan.borrar).toEqual(['5125', '5126']);
    expect(plan.subir).toEqual([nuevo]);
    expect(plan.quedan).toBe(2);
    expect(plan.hayCambios).toBe(true);
  });

  it('no intenta borrar ids que no son de esta carga ni repetidos', () => {
    expect(planDeEvidencias({ tickets, quitados: ['999', '5127', '5127'] }).borrar).toEqual(['5127']);
  });

  it('describe los cambios para el mensaje', () => {
    expect(textoDeCambios({ borrar: ['1'], subir: [1, 2] })).toBe('2 archivos nuevos y 1 archivo quitado');
  });
});
