import { describe, it, expect } from 'vitest';
import {
  corteDiario,
  relojEnZona,
  avisosDeDiesel,
  avisosSinFallas,
  avisosSinInspeccion,
  avisosDeBL,
  anunciosDeBL,
  fechaServidorALocal,
  avisosDeProgramacion,
  avisosDeDespacho,
  avisosDeDocumentos,
  documentosDeViaje,
  recortarAvisos,
  fechaLocal,
  CATEGORIA_AVISO,
  categoriasPorDefecto,
  avisosDeSafety,
  documentosDeModulo,
  documentosConVencimiento,
  avisosDeVencimientos,
  corteSemanal,
  resumenSemanalDeDocumentos,
  avisosDeComentarios,
  fechaUtcALocal,
  avisosSinDiesel,
  avisosDeSolicitudesPendientes,
  avisosDeMisSolicitudes,
} from '../model/avisos';

describe('corteDiario', () => {
  it('antes de las 10 de Monterrey el corte vigente es el de ayer', () => {
    const corte = corteDiario(new Date('2026-11-16T15:59:59Z'));
    expect(corte.fecha).toBe('2026-11-15');
    expect(corte.momento.toISOString()).toBe('2026-11-15T16:00:00.000Z');
  });

  it('a las 10:00 de Monterrey empieza el corte de hoy', () => {
    const corte = corteDiario(new Date('2026-11-16T16:00:00Z'));
    expect(corte.fecha).toBe('2026-11-16');
    expect(corte.momento.toISOString()).toBe('2026-11-16T16:00:00.000Z');
  });

  it('no depende de la hora del servidor ni de UTC: 03:00 UTC sigue siendo el día anterior', () => {
    const corte = corteDiario(new Date('2026-11-17T03:00:00Z'));
    expect(corte.fecha).toBe('2026-11-16');
    expect(corte.momento.toISOString()).toBe('2026-11-16T16:00:00.000Z');
  });

  it('cruza de mes sin romperse', () => {
    expect(corteDiario(new Date('2026-12-01T10:00:00Z')).fecha).toBe('2026-11-30');
  });

  it('lee el reloj de la zona pedida', () => {
    expect(relojEnZona(new Date('2026-11-16T16:05:09Z'))).toMatchObject({ dia: 16, hora: 10, minuto: 5, segundo: 9 });
  });
});

describe('avisosDeDiesel', () => {
  const corte = { fecha: '2026-11-16', momento: new Date(2026, 10, 16, 10, 0, 0) };

  it('suma los acumulados y da un aviso por tipo', () => {
    const avisos = avisosDeDiesel(
      [
        { state_pending_count: '2', fleetone_pending_count: '1' },
        { state_pending_count: '0', fleetone_pending_count: '3' },
        { state_pending_count: '1', fleetone_pending_count: 0 },
      ],
      corte
    );
    expect(avisos.map((a) => a.id)).toEqual(['diesel-state-2026-11-16', 'diesel-fleetone-2026-11-16']);
    expect(avisos[0].subtitulo).toBe('3 estados pendientes en 2 viajes');
    expect(avisos[1].subtitulo).toBe('4 tickets pendientes en 2 viajes');
    expect(avisos[0].created_at).toBe('2026-11-16 10:00:00');
  });

  it('no avisa de lo que está en ceros', () => {
    expect(avisosDeDiesel([{ state_pending_count: '0', fleetone_pending_count: '0' }], corte)).toEqual([]);
  });

  it('usa singular con un solo pendiente', () => {
    const [aviso] = avisosDeDiesel([{ state_pending_count: '1' }], corte);
    expect(aviso.subtitulo).toBe('1 estado pendiente en 1 viaje');
  });
});

describe('avisosSinFallas', () => {
  const ahora = new Date(2026, 10, 16, 12, 0, 0);

  it('avisa de las recientes, con o sin caja', () => {
    const avisos = avisosSinFallas(
      [
        { cl_final_id: '276', fecha_creacion: '2026-11-12 09:44:41', no_camion: '12', no_caja: null, operador: 'Jose', nomenclatura: '257-US-26' },
        { cl_final_id: '272', fecha_creacion: '2026-11-04 10:24:56', no_camion: '12', no_caja: '102', operador: 'Jose', nomenclatura: '249-US-26' },
        { cl_final_id: '100', fecha_creacion: '2026-10-01 10:00:00', no_camion: '1', operador: 'Viejo' },
      ],
      ahora
    );
    expect(avisos.map((a) => a.id)).toEqual(['sin-fallas-276', 'sin-fallas-272']);
    expect(avisos[0].subtitulo).toBe('Camión 12 · Jose');
    expect(avisos[1].subtitulo).toBe('Camión 12 · Caja 102 · Jose');
    expect(avisos[0].titulo).toBe('Inspección sin fallas 257-US-26');
  });
});

describe('avisosSinInspeccion', () => {
  it('solo avisa del operador con más de un viaje', () => {
    const avisos = avisosSinInspeccion([
      { operador: 'Cesar Fierro Santamaría ', nomenclatura: '106-MX-96T1-26', creation_date: '2026-11-06 10:28:27' },
      { operador: 'Cesar Fierro Santamaría', nomenclatura: '105-MX-95T1-26', creation_date: '2026-11-05 08:12:07' },
      { operador: 'Alejandro Zablah Ruiz', nomenclatura: '251-US-26', creation_date: '2026-10-30 13:07:53' },
    ]);
    expect(avisos).toHaveLength(1);
    expect(avisos[0].id).toBe('sin-inspeccion-cesar-fierro-santamaria-v106-MX-96T1-26');
    expect(avisos[0].subtitulo).toBe('Cesar Fierro Santamaría · 2 viajes');
    expect(avisos[0].detalle).toBe('106-MX-96T1-26, 105-MX-95T1-26');
    expect(avisos[0].created_at).toBe('2026-11-06 10:28:27');
  });

  it('resume la lista cuando son muchos viajes', () => {
    const viajes = [1, 2, 3, 4, 5].map((n) => ({ operador: 'Ana', nomenclatura: `${n}-MX-26`, creation_date: `2026-11-0${n} 08:00:00` }));
    expect(avisosSinInspeccion(viajes)[0].detalle).toBe('1-MX-26, 2-MX-26, 3-MX-26 y 2 más');
  });

  it('cambia de id cuando se suma otro viaje, para volver a avisar', () => {
    const viaje = (n) => ({ operador: 'Ana', nomenclatura: `${n}`, creation_date: `2026-11-0${n} 08:00:00` });
    const dos = avisosSinInspeccion([viaje(1), viaje(2)]);
    const tres = avisosSinInspeccion([viaje(1), viaje(2), viaje(3)]);
    expect(dos[0].id).not.toBe(tres[0].id);
  });

  it('conserva el id cuando se inspecciona un viaje anterior y la cuenta baja', () => {
    const viaje = (n) => ({ viaje_id: String(n), operador: 'Ana', creation_date: `2026-11-0${n} 08:00:00` });
    const tres = avisosSinInspeccion([viaje(1), viaje(2), viaje(3)]);
    const dos = avisosSinInspeccion([viaje(2), viaje(3)]);
    expect(dos[0].id).toBe(tres[0].id);
  });

  it('no avisa de operadores que ya no están activos', () => {
    const viajes = ['César Peña', 'César Peña ', 'Óscar', 'Óscar'].map((operador, i) => ({ viaje_id: i, operador }));
    expect(avisosSinInspeccion(viajes, ['Cesar Pena']).map((a) => a.subtitulo)).toEqual(['César Peña · 2 viajes']);
    expect(avisosSinInspeccion(viajes, null)).toHaveLength(2);
    expect(avisosSinInspeccion(viajes, [])).toHaveLength(2);
  });
});

describe('avisosDeProgramacion', () => {
  const ahora = new Date(2026, 10, 16, 9, 30, 0);

  it('fecha la programación la primera vez que se ve y la conserva después', () => {
    const programaciones = [
      { id: '31', nombre_compania: 'PALOS GARZA HUB', destino: 'WILSON, NC', truck_unidad: '10', driver_nombre: 'Luis', salida: '2026-11-17 07:00:00' },
    ];
    const primera = avisosDeProgramacion(programaciones, {}, ahora, 4);
    expect(primera.avisos[0]).toMatchObject({
      id: 'programacion-31',
      subtitulo: 'PALOS GARZA HUB · Camión 10 · Luis',
      detalle: 'WILSON, NC · Sale 17/11 07:00',
      created_at: '2026-11-16 09:30:00',
    });

    const despues = avisosDeProgramacion(programaciones, primera.vistas, new Date(2026, 10, 16, 11, 0, 0), 4);
    expect(despues.avisos[0].created_at).toBe('2026-11-16 09:30:00');
  });

  it('olvida las programaciones que ya no existen', () => {
    const { vistas } = avisosDeProgramacion([], { 31: '2026-11-16 09:30:00' }, ahora, 4);
    expect(vistas).toEqual({});
  });
});

const viajeDeEjemplo = (documentos, faltantes = ['orden_retiro'], paradas = []) => ({
  trip_id: '611',
  trip_number: '266-US-26',
  truck_unidad: '10',
  driver_nombre: 'Luis Enrique',
  creation_date: '2026-11-14 08:54:36',
  etapas: [
    {
      stage_number: '1',
      documentos_adjuntos: documentos.map(([document_id, tipo_documento]) => ({ document_id, tipo_documento })),
      documentos_faltantes: faltantes.length,
      documentos_faltantes_lista: faltantes,
      stops_in_transit: paradas,
    },
  ],
});

describe('avisosDeDespacho', () => {
  it('un aviso por viaje en despacho, con lo que le falta', () => {
    const [aviso] = avisosDeDespacho([viajeDeEjemplo([['7350', 'doda']])], 1);
    expect(aviso).toMatchObject({
      id: 'despacho-611',
      titulo: 'Viaje en despacho 266-US-26',
      subtitulo: 'Camión 10 · Luis Enrique',
      detalle: 'Faltan 1: ORDEN RETIRO',
      created_at: '2026-11-14 08:54:36',
    });
  });
});

describe('avisosDeDocumentos', () => {
  const ahora = new Date(2026, 10, 16, 12, 0, 0);

  it('la primera vez solo toma nota, sin avisar', () => {
    const { avisos, base } = avisosDeDocumentos([viajeDeEjemplo([['7350', 'doda']])], null, ahora, 1);
    expect(avisos).toEqual([]);
    expect(base).toEqual({ 611: ['7350'] });
  });

  it('un viaje que aparece después tampoco avisa de los documentos con los que nació', () => {
    const { avisos } = avisosDeDocumentos([viajeDeEjemplo([['7350', 'doda']])], {}, ahora, 1);
    expect(avisos).toEqual([]);
  });

  it('junta en un solo aviso los documentos que entraron a la vez', () => {
    const { avisos, base } = avisosDeDocumentos(
      [viajeDeEjemplo([['7350', 'doda'], ['7351', 'entry'], ['7352', 'bl']])],
      { 611: ['7350'] },
      ahora,
      1,
    );
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({
      id: 'documentos-611-7351-7352',
      titulo: '2 documentos agregados 266-US-26',
      subtitulo: 'ENTRY, BL',
      detalle: 'Faltan 1: ORDEN RETIRO',
      created_at: '2026-11-16 12:00:00',
    });
    expect(base[611]).toEqual(['7350', '7351', '7352']);
  });

  it('dice cuando ya no falta nada', () => {
    const { avisos } = avisosDeDocumentos(
      [viajeDeEjemplo([['7350', 'doda'], ['7366', 'orden_retiro']], [])],
      { 611: ['7350'] },
      ahora,
      1,
    );
    expect(avisos[0].titulo).toBe('Documento agregado 266-US-26');
    expect(avisos[0].detalle).toBe('Documentos completos');
  });

  it('cuenta el BL firmado de las paradas', () => {
    const viaje = viajeDeEjemplo([['7350', 'doda']], [], [{ bl_firmado_doc: { document_id: '7353' } }, { bl_firmado_doc: null }]);
    expect(documentosDeViaje(viaje)).toEqual([
      { id: '7350', tipo: 'doda' },
      { id: '7353', tipo: 'bl_firmado' },
    ]);
  });

  it('sin cambios no avisa', () => {
    const { avisos } = avisosDeDocumentos([viajeDeEjemplo([['7350', 'doda']])], { 611: ['7350'] }, ahora, 1);
    expect(avisos).toEqual([]);
  });
});

describe('recortarAvisos', () => {
  it('tira los de más de 14 días y respeta el máximo', () => {
    const ahora = new Date(2026, 10, 16, 12, 0, 0);
    const avisos = [
      { id: 'a', created_at: fechaLocal(new Date(2026, 10, 16, 11, 0, 0)) },
      { id: 'b', created_at: fechaLocal(new Date(2026, 10, 10, 11, 0, 0)) },
      { id: 'c', created_at: fechaLocal(new Date(2026, 9, 20, 11, 0, 0)) },
    ];
    expect(recortarAvisos(avisos, ahora).map((a) => a.id)).toEqual(['a', 'b']);
    expect(recortarAvisos(avisos, ahora, 1).map((a) => a.id)).toEqual(['a']);
  });
});

describe('categorías', () => {
  it('cada aviso dice a qué lista pertenece', () => {
    const corte = { fecha: '2026-11-16', momento: new Date(2026, 10, 16, 10, 0, 0) };
    const [state, fleet] = avisosDeDiesel([{ state_pending_count: '1', fleetone_pending_count: '1' }], corte);
    expect(state.categoria).toBe(CATEGORIA_AVISO.DIESEL_STATE);
    expect(fleet.categoria).toBe(CATEGORIA_AVISO.DIESEL_FLEETONE);
    expect(avisosDeDespacho([viajeDeEjemplo([])], 1)[0].categoria).toBe(CATEGORIA_AVISO.VIAJE_DESPACHO);
  });

  it('sin listas del servidor, reparte por permiso de pantalla', () => {
    const categorias = categoriasPorDefecto({ veDiesel: false, recibeInspecciones: true, veProgramacion: false, veDespacho: true });
    expect([...categorias].sort()).toEqual(
      [
        CATEGORIA_AVISO.SIN_FALLAS,
        CATEGORIA_AVISO.SIN_INSPECCION,
        CATEGORIA_AVISO.VIAJE_DESPACHO,
        CATEGORIA_AVISO.VIAJE_DOCUMENTOS,
      ].sort(),
    );
  });
});

describe('avisosDeSafety', () => {
  const corte = { fecha: '2026-11-17', momento: new Date(2026, 10, 17, 10, 0, 0) };

  it('un aviso por columna, con los viajes a los que les falta ese documento', () => {
    const avisos = avisosDeSafety(
      [
        { libro_electronico: 'a.pdf', reporte_diesel: null, reporte_pcmiller: null },
        { libro_electronico: null, reporte_diesel: null, reporte_pcmiller: 'c.pdf' },
        { libro_electronico: 'a.pdf', reporte_diesel: 'b.pdf', reporte_pcmiller: 'c.pdf' },
      ],
      corte,
    );
    expect(avisos.map((a) => [a.id, a.subtitulo])).toEqual([
      ['safety_libro-2026-11-17', '1 viaje sin Libro electrónico'],
      ['safety_diesel-2026-11-17', '2 viajes sin Reporte Diesel'],
      ['safety_pcmiller-2026-11-17', '1 viaje sin Reporte PC Miller'],
    ]);
    expect(avisos[0]).toMatchObject({ categoria: CATEGORIA_AVISO.SAFETY_LIBRO, created_at: '2026-11-17 10:00:00' });
  });

  it('una columna al corriente no avisa', () => {
    const avisos = avisosDeSafety([{ libro_electronico: 'a.pdf', reporte_diesel: 'b.pdf', reporte_pcmiller: null }], corte);
    expect(avisos.map((a) => a.categoria)).toEqual([CATEGORIA_AVISO.SAFETY_PCMILLER]);
  });
});

describe('avisos de documentos', () => {
  const corteDel = (fecha) => corteDiario(new Date(`${fecha}T17:00:00Z`));
  const doc = (vencimiento, extra = {}) => ({
    modulo: 'cajas',
    duenoId: '1',
    dueno: 'Caja 104',
    clave: 'Fianza',
    documento: 'Fianza',
    vencimiento,
    ...extra,
  });

  it('solo toma requisitos con vencimiento, activos, con archivo y con fecha', () => {
    const lista = documentosDeModulo(
      'camiones',
      [
        { key_name: 'seguro', label: 'Seguro', tiene_vencimiento: 1, activo: 1 },
        { key_name: 'TAG', label: 'TAG', tiene_vencimiento: 0, activo: 1 },
        { key_name: 'viejo', label: 'Viejo', tiene_vencimiento: 1, activo: 0 },
        { key_name: 'CAB', label: 'Cab Card', tiene_vencimiento: 1, activo: 1 },
        { key_name: 'COI', label: 'COI', tiene_vencimiento: 1, activo: 1 },
      ],
      [
        {
          id: '7',
          nombre: 'Camión 7',
          docs: {
            seguro: { fecha_vencimiento: '2026-12-01', url_pdf: 'a.pdf' },
            TAG: { fecha_vencimiento: '2026-12-01', url_pdf: 'b.pdf' },
            viejo: { fecha_vencimiento: '2026-12-01', url_pdf: 'c.pdf' },
            CAB: { fecha_vencimiento: '2026-12-01', url_pdf: null },
            COI: { fecha_vencimiento: '0000-00-00', url_pdf: 'd.pdf' },
          },
        },
      ],
    );
    expect(lista).toEqual([
      { modulo: 'camiones', duenoId: '7', dueno: 'Camión 7', clave: 'seguro', documento: 'Seguro', vencimiento: '2026-12-01' },
    ]);
  });

  it('acepta los requisitos de IMA, que llegan como booleanos', () => {
    const lista = documentosConVencimiento({
      ima: {
        requisitos: [{ key_name: 'MC', label: 'MC', tiene_vencimiento: true, activo: true }],
        valores: { MC: { fecha_vencimiento: '2027-05-03', url_pdf: 'mc.pdf' } },
      },
    });
    expect(lista).toEqual([
      { modulo: 'ima', duenoId: 'ima', dueno: 'IMA Express', clave: 'MC', documento: 'MC', vencimiento: '2027-05-03' },
    ]);
  });

  it('deja fuera a los conductores dados de baja', () => {
    const requisitos = [{ key_name: 'Licencia', label: 'Licencia', tiene_vencimiento: 1, activo: 1 }];
    const docs = { Licencia: { fecha_vencimiento: '2026-01-01', url_pdf: 'l.pdf' } };
    const lista = documentosConVencimiento({
      conductores: {
        requisitos,
        unidades: [
          { driver_id: '1', nombre: 'Activo', estado: 'Activo', docs },
          { driver_id: '2', nombre: 'De baja', estado: 'Baja', docs },
          { driver_id: '3', nombre: 'Sin estado', docs },
        ],
      },
    });
    expect(lista.map((d) => d.dueno)).toEqual(['Activo', 'Sin estado']);
  });

  it('avisa por vencer el día que le falta un mes y lo mantiene dos semanas', () => {
    expect(avisosDeVencimientos([doc('2026-12-24')], corteDel('2026-11-24'))).toEqual([
      expect.objectContaining({
        id: 'doc-por-vencer-cajas-1-Fianza-2026-12-24',
        categoria: CATEGORIA_AVISO.DOC_POR_VENCER,
        titulo: 'Documento por vencer · Fianza',
        subtitulo: 'Cajas · Caja 104',
        detalle: 'Vence el 24/12/2026 (en 30 días)',
      }),
    ]);
    expect(avisosDeVencimientos([doc('2026-12-25')], corteDel('2026-11-24'))).toEqual([]);
    expect(avisosDeVencimientos([doc('2026-12-11')], corteDel('2026-11-24'))).toHaveLength(1);
    expect(avisosDeVencimientos([doc('2026-12-10')], corteDel('2026-11-24'))).toEqual([]);
  });

  it('avisa vencido al día siguiente del vencimiento', () => {
    expect(avisosDeVencimientos([doc('2026-11-24')], corteDel('2026-11-24'))).toEqual([]);
    const [aviso] = avisosDeVencimientos([doc('2026-11-23')], corteDel('2026-11-24'));
    expect(aviso).toMatchObject({ categoria: CATEGORIA_AVISO.DOC_VENCIDO, detalle: 'Venció el 23/11/2026' });
    expect(avisosDeVencimientos([doc('2026-11-10')], corteDel('2026-11-24'))).toHaveLength(1);
    expect(avisosDeVencimientos([doc('2026-11-09')], corteDel('2026-11-24'))).toEqual([]);
  });

  it('el corte semanal es el lunes a las 10 de Monterrey', () => {
    expect(corteSemanal(new Date('2026-11-23T15:59:00Z')).fecha).toBe('2026-11-16');
    const semana = corteSemanal(new Date('2026-11-26T20:00:00Z'));
    expect(semana.fecha).toBe('2026-11-23');
    expect(semana.momento.toISOString()).toBe('2026-11-23T16:00:00.000Z');
  });

  it('el resumen semanal cuenta por módulo y no sale si todo está al día', () => {
    const semana = corteSemanal(new Date('2026-11-24T17:00:00Z'));
    const [resumen] = resumenSemanalDeDocumentos(
      [doc('2026-01-01'), doc('2026-12-01'), doc('2025-05-05', { modulo: 'camiones' }), doc('2027-06-01', { modulo: 'ima' })],
      semana,
      '2026-11-24',
    );
    expect(resumen).toMatchObject({
      id: 'doc-semanal-2026-11-23',
      categoria: CATEGORIA_AVISO.DOC_SEMANAL,
      subtitulo: '2 vencidos · 1 por vencer',
      detalle: 'Camiones: 1 vencido · Cajas: 1 vencido, 1 por vencer',
    });
    expect(resumenSemanalDeDocumentos([doc('2027-06-01')], semana, '2026-11-24')).toEqual([]);
  });

  it('por defecto los reciben quienes ven algún módulo de IMA Manager', () => {
    expect([...categoriasPorDefecto({ veDocumentos: true })]).toEqual([
      CATEGORIA_AVISO.DOC_POR_VENCER,
      CATEGORIA_AVISO.DOC_VENCIDO,
      CATEGORIA_AVISO.DOC_SEMANAL,
    ]);
  });
});

describe('avisos de comentarios de viaje', () => {
  const base = {
    id: '901', fecha_utc: '2026-12-17 20:53:28', trip_id: '651', stage_id: '2517', stage_number: '3',
    comentario: 'Hora de descarga: 9:00-16:00', anterior: '', nuevo: true, usuario_id: '15', autor: 'Israel',
    app: 'Desktop', nomenclatura: '651-US-26',
  };

  it('arma el aviso con el viaje, la etapa, el comentario y quién lo puso', () => {
    const [aviso] = avisosDeComentarios([base], { usuarioId: '14' });
    expect(aviso).toMatchObject({
      id: 'comentario-901',
      categoria: CATEGORIA_AVISO.VIAJE_COMENTARIO,
      tipo: 'comentario',
      titulo: 'Comentario nuevo 651-US-26 · Etapa 3',
      subtitulo: '«Hora de descarga: 9:00-16:00»',
      detalle: 'Israel',
      destino: { ruta: '/edit-trip/651' },
    });
  });

  it('la hora sale en la de la oficina, no en UTC', () => {
    expect(fechaUtcALocal('2026-12-17 20:53:28')).toBe('2026-12-17 14:53:28');
  });

  it('un cambio dice qué decía antes', () => {
    const [aviso] = avisosDeComentarios([{ ...base, nuevo: false, anterior: 'arrive', comentario: 'bison' }]);
    expect(aviso.titulo).toBe('Comentario cambiado 651-US-26 · Etapa 3');
    expect(aviso.detalle).toBe('Israel · Antes: «arrive»');
  });

  it('no avisa a quien escribió el comentario', () => {
    expect(avisosDeComentarios([base], { usuarioId: '15' })).toEqual([]);
  });

  it('sin usuario dice si vino del celular', () => {
    expect(avisosDeComentarios([{ ...base, autor: null, usuario_id: null, app: 'Movil' }])[0].detalle).toBe('Desde el celular');
  });

  it('lo recibe por omisión quien entra al Administrador de viajes', () => {
    expect(categoriasPorDefecto({ veViajes: true }).has(CATEGORIA_AVISO.VIAJE_COMENTARIO)).toBe(true);
    expect(categoriasPorDefecto({ veViajes: false }).has(CATEGORIA_AVISO.VIAJE_COMENTARIO)).toBe(false);
  });
});

describe('avisos de viajes sin diesel', () => {
  const viaje = {
    trip_id: '645', nomenclatura: '287-US-108T2-26', status: 'Almost Over', operador: 'Luis Enrique Mellado',
    camion: '10', fecha_utc: '2026-12-12 14:14:11', autor: 'Blanca',
  };

  it('dice qué viaje, con qué camión y operador, y lleva a su diesel', () => {
    expect(avisosSinDiesel([viaje])[0]).toMatchObject({
      id: 'sin-diesel-645',
      categoria: CATEGORIA_AVISO.VIAJE_SIN_DIESEL,
      tipo: 'sin_diesel',
      titulo: 'Viaje sin diesel 287-US-108T2-26',
      subtitulo: 'Camión 10 · Luis Enrique Mellado',
      detalle: 'Pasó a Almost Over sin ninguna carga de diesel · Blanca',
      created_at: '2026-12-12 08:14:11',
      destino: { ruta: '/detalle-diesel/645' },
    });
  });

  it('sin camión ni operador lo dice', () => {
    expect(avisosSinDiesel([{ ...viaje, camion: null, operador: null }])[0].subtitulo).toBe('Sin camión ni operador');
  });

  it('lo recibe por omisión quien entra a Gastos diesel', () => {
    expect(categoriasPorDefecto({ veDiesel: true }).has(CATEGORIA_AVISO.VIAJE_SIN_DIESEL)).toBe(true);
  });
});

describe('avisos de solicitudes para eliminar gastos', () => {
  const solicitud = {
    id: '7', id_gasto: '1702', motivo: 'Gasto duplicado, es el mismo que el #1701', solicitado_por: '29',
    solicitante: 'Ashlye', solicitado_en: '2026-12-18 16:00:00', estado: 'pendiente', revisor: null, revisado_en: null,
    nota_revision: null, gasto: { fecha: '2026-12-17', proveedor: 'AutoZone', monto: 125.5, moneda: 'USD' },
  };

  it('a quien revisa: una por solicitud pendiente, en hora de la oficina, abre la pestaña', () => {
    expect(avisosDeSolicitudesPendientes([solicitud], { usuarioId: '14' })[0]).toMatchObject({
      categoria: CATEGORIA_AVISO.GASTO_ELIMINACION,
      titulo: 'Solicitud para eliminar el gasto #1702',
      subtitulo: 'AutoZone · 2026-12-17 · 125.50 USD',
      detalle: 'Ashlye: «Gasto duplicado, es el mismo que el #1701»',
      created_at: '2026-12-18 10:00:00',
      destino: { ruta: '/admin-gastos-generales', estado: { pestana: 'solicitudes' } },
    });
    expect(avisosDeSolicitudesPendientes([solicitud], { usuarioId: '29' })).toEqual([]);
  });

  it('a quien pidió: solo las resueltas, con quién y su nota', () => {
    const rechazada = { ...solicitud, estado: 'rechazada', revisor: 'Israel', nota_revision: 'No está duplicado', revisado_en: '2026-12-18 18:00:00' };
    const [aviso] = avisosDeMisSolicitudes([solicitud, rechazada]);
    expect(aviso).toMatchObject({ titulo: 'No se eliminó el gasto #1702', detalle: 'Israel: «No está duplicado»' });
  });

  it('por omisión: revisa quien puede eliminar; se entera quien entra al Administrador gastos', () => {
    expect(categoriasPorDefecto({ revisaGastos: true }).has(CATEGORIA_AVISO.GASTO_ELIMINACION)).toBe(true);
    expect(categoriasPorDefecto({ veGastos: true }).has(CATEGORIA_AVISO.GASTO_ELIMINACION_RESUELTA)).toBe(true);
  });
});

describe('BL firmados', () => {
  const bl = (id, trip_id, created_at = '2026-12-14 08:11:24') => ({ id: String(id), trip_id, created_at, mensaje: `BL ${trip_id}` });

  it('junta los archivos del mismo viaje en un aviso con el id más nuevo', () => {
    const avisos = avisosDeBL([bl(66, '646', '2026-12-14 08:11:42'), bl(68, '659'), bl(64, '646'), bl(65, '646')]);
    expect(avisos.map((a) => [a.id, a.documentos])).toEqual([['66', 3], ['68', 1]]);
    expect(avisos[0].created_at).toBe('2026-12-14 09:11:42');
  });

  it('anuncia una sola vez cada viaje', () => {
    expect(anunciosDeBL([bl(1, '646'), bl(2, '646'), bl(3, '659')])).toEqual(['BL 646 (2 archivos)', 'BL 659']);
  });

  it('pasa la hora del servidor a la de la oficina, también al cambiar de día', () => {
    expect(fechaServidorALocal('2026-12-31 23:30:00')).toBe('2027-01-01 00:30:00');
    expect(fechaServidorALocal('')).toBe('');
  });
});
