import { describe, expect, it } from 'vitest';
import { contar } from '../plural';

describe('contar', () => {
  it('usa singular solo con uno', () => {
    expect(contar(1, 'servicio')).toBe('1 servicio');
    expect(contar(0, 'servicio')).toBe('0 servicios');
    expect(contar(3, 'servicio')).toBe('3 servicios');
  });

  it('acepta el plural irregular y cantidades en texto', () => {
    expect(contar('1', 'inspección', 'inspecciones')).toBe('1 inspección');
    expect(contar(11, 'inspección', 'inspecciones')).toBe('11 inspecciones');
  });
});
