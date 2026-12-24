import { describe, expect, it } from 'vitest';
import { archivoPermitido, pesoLegible, tiposLegibles } from '../archivos';

describe('archivos por subir', () => {
  it('respeta los tipos que acepta cada documento', () => {
    const viaje = 'application/pdf,image/jpeg,image/png';
    expect(archivoPermitido({ name: 'bl.pdf', type: 'application/pdf' }, viaje)).toBe(true);
    expect(archivoPermitido({ name: 'bl.docx', type: 'application/msword' }, viaje)).toBe(false);
    expect(archivoPermitido({ name: 'foto.webp', type: 'image/webp' }, 'image/*')).toBe(true);
    expect(archivoPermitido({ name: 'Hoja.XLSX', type: '' }, '.xlsx')).toBe(true);
  });

  it('nombra los tipos y el peso para leerse', () => {
    expect(tiposLegibles('application/pdf,image/jpeg,image/png')).toBe('PDF, JPG o PNG');
    expect(tiposLegibles('application/pdf')).toBe('PDF');
    expect(tiposLegibles('image/*')).toBe('de imagen');
    expect(pesoLegible(300)).toBe('1 KB');
    expect(pesoLegible(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });
});
