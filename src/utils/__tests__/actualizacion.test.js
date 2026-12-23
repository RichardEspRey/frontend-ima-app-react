import { afterEach, describe, expect, it, vi } from 'vitest';
import { botonDeActualizacion, ejecutarActualizacion, hayActualizacion } from '../actualizacion';

const boton = (fase, extra) => botonDeActualizacion({ fase, version: '1.6.9', porcentaje: 0, ...extra });

describe('actualización de la app', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('dice si ya se tiene la última versión y deja buscar otra vez', () => {
    expect(boton('al-dia')).toMatchObject({ accion: 'buscar', nota: 'Ya tienes la última versión.' });
    expect(boton('sin-respuesta').nota).toMatch(/No se pudo buscar/);
  });

  it('el mismo botón descarga, muestra el avance y reinicia', () => {
    expect(boton('disponible')).toMatchObject({ texto: 'Actualizar a la 1.6.9', accion: 'descargar' });
    expect(boton('disponible', { version: 'nueva' }).texto).toBe('Actualizar');
    expect(boton('descargando', { porcentaje: 45.8 })).toEqual({ texto: 'Descargando… 45%', accion: null });
    expect(boton('lista')).toMatchObject({ texto: 'Reiniciar para instalar', accion: 'instalar' });
  });

  it('el menú lateral solo lo enseña cuando hay versión nueva', () => {
    const fases = ['reposo', 'buscando', 'al-dia', 'sin-respuesta', 'disponible', 'descargando', 'lista'];
    expect(fases.filter((fase) => hayActualizacion({ fase }))).toEqual(['disponible', 'descargando', 'lista']);
  });

  it('cada acción llama a lo suyo', () => {
    const electron = { checkForUpdates: vi.fn(), descargarUpdate: vi.fn(), instalarUpdate: vi.fn() };
    vi.stubGlobal('window', { electron });
    ejecutarActualizacion('instalar');
    ejecutarActualizacion(null);
    expect(electron.instalarUpdate).toHaveBeenCalledTimes(1);
    expect(electron.descargarUpdate).not.toHaveBeenCalled();
    ejecutarActualizacion('descargar');
    expect(electron.descargarUpdate).toHaveBeenCalledTimes(1);
  });
});
