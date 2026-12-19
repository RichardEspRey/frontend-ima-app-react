import { describe, it, expect } from 'vitest';
import { CATEGORIA, categoriasPorDefecto } from '../avisos';
import {
  avisosDeMisSolicitudes,
  avisosDeSolicitudesPendientes,
  puedeEliminarGastos,
  resumenDeGasto,
  validarMotivo,
} from '../solicitudesGastos';

const solicitud = {
  id: '7', id_gasto: '1702', motivo: 'Gasto duplicado, es el mismo que el #1701', solicitado_por: '29',
  solicitante: 'Ashlye', solicitado_en: '2026-12-18 16:00:00', estado: 'pendiente',
  revisado_por: null, revisor: null, revisado_en: null, nota_revision: null,
  gasto: { fecha: '2026-12-17', proveedor: 'AutoZone', descripcion: null, monto: 125.5, moneda: 'USD', pais: 'US', eliminado: false },
};

describe('validarMotivo', () => {
  it('pide un motivo con al menos 10 letras', () => {
    expect(validarMotivo('dup').ok).toBe(false);
    expect(validarMotivo('   ').error).toMatch(/al menos 10/);
  });

  it('limpia espacios de más', () => {
    expect(validarMotivo('  Gasto   duplicado  ')).toEqual({ ok: true, motivo: 'Gasto duplicado' });
  });
});

describe('puedeEliminarGastos', () => {
  it('los Admin siempre; los demás con el permiso', () => {
    expect(puedeEliminarGastos({ tipoUsuario: 'Admin', permisos: {} })).toBe(true);
    expect(puedeEliminarGastos({ tipoUsuario: 'Administrativo', permisos: { gastos_eliminar: true } })).toBe(true);
    expect(puedeEliminarGastos({ tipoUsuario: 'Administrativo', permisos: {} })).toBe(false);
  });
});

describe('resumenDeGasto', () => {
  it('junta proveedor, fecha y monto', () => {
    expect(resumenDeGasto(solicitud.gasto)).toBe('AutoZone · 2026-12-17 · 125.50 USD');
  });
});

describe('avisos de solicitudes', () => {
  it('a quien revisa: una por solicitud pendiente, en hora de la oficina', () => {
    const [aviso] = avisosDeSolicitudesPendientes([solicitud], { usuarioId: '14' });
    expect(aviso).toMatchObject({
      id: 'solicitud-gasto-7',
      categoria: CATEGORIA.GASTO_ELIMINACION,
      titulo: 'Solicitud para eliminar el gasto #1702',
      subtitulo: 'AutoZone · 2026-12-17 · 125.50 USD',
      detalle: 'Ashlye: «Gasto duplicado, es el mismo que el #1701»',
      created_at: '2026-12-18 10:00:00',
      destino: { ruta: '/admin-gastos-generales', estado: { pestana: 'solicitudes' } },
    });
  });

  it('no le avisa a quien la pidió aunque pueda revisar', () => {
    expect(avisosDeSolicitudesPendientes([solicitud], { usuarioId: '29' })).toEqual([]);
  });

  it('a quien pidió: solo las resueltas, con la nota', () => {
    const aprobada = { ...solicitud, estado: 'aprobada', revisor: 'Richard', revisado_en: '2026-12-18 17:00:00' };
    const rechazada = { ...solicitud, id: '8', estado: 'rechazada', revisor: 'Israel', nota_revision: 'No está duplicado', revisado_en: '2026-12-18 18:00:00' };
    const avisos = avisosDeMisSolicitudes([solicitud, aprobada, rechazada]);
    expect(avisos.map((a) => a.titulo)).toEqual(['Se eliminó el gasto #1702', 'No se eliminó el gasto #1702']);
    expect(avisos[1].detalle).toBe('Israel: «No está duplicado»');
    expect(avisos[0].categoria).toBe(CATEGORIA.GASTO_ELIMINACION_RESUELTA);
  });

  it('por omisión: revisa quien tiene el permiso; se entera quien entra a Administrador gastos', () => {
    const revisor = categoriasPorDefecto({ puede: (p) => p === 'gastos_eliminar', recibeInspecciones: false });
    expect(revisor.has(CATEGORIA.GASTO_ELIMINACION)).toBe(true);
    const capturista = categoriasPorDefecto({ puede: (p) => p === 'gastos_admin_general', recibeInspecciones: false });
    expect(capturista.has(CATEGORIA.GASTO_ELIMINACION_RESUELTA)).toBe(true);
    expect(capturista.has(CATEGORIA.GASTO_ELIMINACION)).toBe(false);
  });
});
