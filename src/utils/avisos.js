export const ZONA_AVISOS = 'America/Monterrey';
export const HORA_CORTE_DIESEL = 10;
export const DIAS_DE_AVISO = 14;

export const CATEGORIA = {
  DIESEL_STATE: 'diesel_state',
  DIESEL_FLEETONE: 'diesel_fleetone',
  SIN_FALLAS: 'sin_fallas',
  SIN_INSPECCION: 'sin_inspeccion',
  VIAJE_PROGRAMADO: 'viaje_programado',
  VIAJE_DESPACHO: 'viaje_despacho',
  VIAJE_DOCUMENTOS: 'viaje_documentos',
  SAFETY_LIBRO: 'safety_libro',
  SAFETY_DIESEL: 'safety_diesel',
  SAFETY_PCMILLER: 'safety_pcmiller',
  DOC_POR_VENCER: 'doc_por_vencer',
  DOC_VENCIDO: 'doc_vencido',
  DOC_SEMANAL: 'doc_semanal',
  VIAJE_COMENTARIO: 'viaje_comentario',
  VIAJE_SIN_DIESEL: 'viaje_sin_diesel',
  GASTO_ELIMINACION: 'gasto_eliminacion',
  GASTO_ELIMINACION_RESUELTA: 'gasto_eliminacion_resuelta',
};

export const PERMISOS_DE_DOCUMENTOS = ['ima_documentos', 'ima_conductores', 'ima_camiones', 'ima_cajas'];

export const categoriasPorDefecto = ({ puede, recibeInspecciones }) =>
  new Set([
    ...(PERMISOS_DE_DOCUMENTOS.some(puede)
      ? [CATEGORIA.DOC_POR_VENCER, CATEGORIA.DOC_VENCIDO, CATEGORIA.DOC_SEMANAL]
      : []),
    ...(puede('gastos_diesel') ? [CATEGORIA.DIESEL_STATE, CATEGORIA.DIESEL_FLEETONE, CATEGORIA.VIAJE_SIN_DIESEL] : []),
    ...(recibeInspecciones ? [CATEGORIA.SIN_FALLAS, CATEGORIA.SIN_INSPECCION] : []),
    ...(puede('viajes_tab_programacion') ? [CATEGORIA.VIAJE_PROGRAMADO] : []),
    ...(puede('viajes_tab_despacho') ? [CATEGORIA.VIAJE_DESPACHO, CATEGORIA.VIAJE_DOCUMENTOS] : []),
    ...(puede('viajes_admin') ? [CATEGORIA.VIAJE_COMENTARIO] : []),
    ...(puede('gastos_eliminar') ? [CATEGORIA.GASTO_ELIMINACION] : []),
    ...(puede('gastos_admin_general') ? [CATEGORIA.GASTO_ELIMINACION_RESUELTA] : []),
    ...(puede('safety_general')
      ? [CATEGORIA.SAFETY_LIBRO, CATEGORIA.SAFETY_DIESEL, CATEGORIA.SAFETY_PCMILLER]
      : []),
  ]);

const dosDigitos = (n) => String(n).padStart(2, '0');

export const fechaLocal = (fecha) =>
  `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())} ` +
  `${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}:${dosDigitos(fecha.getSeconds())}`;

export const relojEnZona = (fecha, zona = ZONA_AVISOS) => {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zona,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(fecha)
      .map((p) => [p.type, p.value])
  );
  return {
    anio: Number(partes.year),
    mes: Number(partes.month),
    dia: Number(partes.day),
    hora: Number(partes.hour),
    minuto: Number(partes.minute),
    segundo: Number(partes.second),
  };
};

export const corteDiario = (ahora, { zona = ZONA_AVISOS, hora = HORA_CORTE_DIESEL } = {}) => {
  const reloj = relojEnZona(ahora, zona);
  const yaPaso = reloj.hora >= hora;
  const dia = new Date(Date.UTC(reloj.anio, reloj.mes - 1, reloj.dia - (yaPaso ? 0 : 1)));
  const segundosDesdeElCorte =
    (reloj.hora - hora + (yaPaso ? 0 : 24)) * 3600 + reloj.minuto * 60 + reloj.segundo;
  return {
    fecha: dia.toISOString().slice(0, 10),
    momento: new Date(ahora.getTime() - segundosDesdeElCorte * 1000),
  };
};

const entero = (valor) => parseInt(valor || 0, 10) || 0;

const plural = (n, singular, pluralizado) => `${n} ${n === 1 ? singular : pluralizado}`;

export const avisosDeDiesel = (viajes, corte) => {
  const resumen = (campo) => {
    const conPendientes = viajes.filter((v) => entero(v[campo]) > 0);
    return {
      viajes: conPendientes.length,
      total: conPendientes.reduce((suma, v) => suma + entero(v[campo]), 0),
    };
  };
  const creado = fechaLocal(corte.momento);
  const state = resumen('state_pending_count');
  const fleet = resumen('fleetone_pending_count');
  const avisos = [];

  if (state.total > 0) {
    avisos.push({
      id: `diesel-state-${corte.fecha}`,
      categoria: CATEGORIA.DIESEL_STATE,
      tipo: 'diesel',
      titulo: 'State pending',
      subtitulo: `${plural(state.total, 'estado pendiente', 'estados pendientes')} en ${plural(state.viajes, 'viaje', 'viajes')}`,
      created_at: creado,
      destino: { ruta: '/admin-diesel', estado: { tabValue: 0 } },
    });
  }
  if (fleet.total > 0) {
    avisos.push({
      id: `diesel-fleetone-${corte.fecha}`,
      categoria: CATEGORIA.DIESEL_FLEETONE,
      tipo: 'diesel',
      titulo: 'Fleet One pending',
      subtitulo: `${plural(fleet.total, 'ticket pendiente', 'tickets pendientes')} en ${plural(fleet.viajes, 'viaje', 'viajes')}`,
      created_at: creado,
      destino: { ruta: '/admin-diesel', estado: { tabValue: 0 } },
    });
  }
  return avisos;
};

export const DOCUMENTOS_DE_SAFETY = [
  { campo: 'libro_electronico', categoria: CATEGORIA.SAFETY_LIBRO, nombre: 'Libro electrónico' },
  { campo: 'reporte_diesel', categoria: CATEGORIA.SAFETY_DIESEL, nombre: 'Reporte Diesel' },
  { campo: 'reporte_pcmiller', categoria: CATEGORIA.SAFETY_PCMILLER, nombre: 'Reporte PC Miller' },
];

export const avisosDeSafety = (viajes, corte) => {
  const creado = fechaLocal(corte.momento);
  return DOCUMENTOS_DE_SAFETY.map((documento) => ({
    documento,
    faltan: viajes.filter((viaje) => !viaje[documento.campo]).length,
  }))
    .filter(({ faltan }) => faltan > 0)
    .map(({ documento, faltan }) => ({
      id: `${documento.categoria}-${corte.fecha}`,
      categoria: documento.categoria,
      tipo: 'safety',
      titulo: `${documento.nombre} pendiente`,
      subtitulo: `${plural(faltan, 'viaje', 'viajes')} sin ${documento.nombre}`,
      created_at: creado,
      destino: { ruta: '/safety' },
    }));
};

const unidadesDe = (fila) =>
  [fila.no_camion ? `Camión ${fila.no_camion}` : '', fila.no_caja ? `Caja ${fila.no_caja}` : '']
    .filter(Boolean)
    .join(' · ');

const nomenclaturaSimple = (fila) =>
  [fila.trip_number, fila.country_code, fila.trip_year].filter(Boolean).join('-');

const MAXIMO_EN_DETALLE = 3;

const resumirLista = (elementos) =>
  elementos.length <= MAXIMO_EN_DETALLE
    ? elementos.join(', ')
    : `${elementos.slice(0, MAXIMO_EN_DETALLE).join(', ')} y ${elementos.length - MAXIMO_EN_DETALLE} más`;

export const avisosSinFallas = (inspecciones, ahora) => {
  const limite = fechaLocal(new Date(ahora.getTime() - DIAS_DE_AVISO * 86400000)).slice(0, 10);
  return inspecciones
    .filter((fila) => String(fila.fecha_creacion || '').slice(0, 10) >= limite)
    .map((fila) => ({
      id: `sin-fallas-${fila.cl_final_id}`,
      categoria: CATEGORIA.SIN_FALLAS,
      tipo: 'mantenimiento',
      titulo: `Inspección sin fallas ${fila.nomenclatura || nomenclaturaSimple(fila)}`.trim(),
      subtitulo: [unidadesDe(fila), fila.operador].filter(Boolean).join(' · '),
      created_at: fila.fecha_creacion,
      destino: { ruta: '/mantenimiento?pestana=inspecciones&sub=sin-fallas' },
    }));
};

const llaveDeOperador = (nombre) =>
  nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const avisosSinInspeccion = (viajes, operadoresActivos = null) => {
  const activos = operadoresActivos?.length ? new Set(operadoresActivos.map((o) => llaveDeOperador(String(o)))) : null;
  const porOperador = new Map();
  viajes.forEach((viaje) => {
    const operador = String(viaje.operador || '').trim();
    if (!operador) return;
    const llave = llaveDeOperador(operador);
    if (activos && !activos.has(llave)) return;
    const grupo = porOperador.get(llave) || { operador, viajes: [] };
    grupo.viajes.push(viaje);
    porOperador.set(llave, grupo);
  });

  return [...porOperador.entries()]
    .filter(([, grupo]) => grupo.viajes.length > 1)
    .map(([llave, grupo]) => {
      const ultimo = grupo.viajes.reduce((a, b) => (String(b.creation_date || '') > String(a.creation_date || '') ? b : a));
      const nomenclaturas = grupo.viajes.map((v) => v.nomenclatura).filter(Boolean);
      return {
        id: `sin-inspeccion-${llave}-v${ultimo.viaje_id ?? ultimo.nomenclatura ?? ''}`,
        categoria: CATEGORIA.SIN_INSPECCION,
        tipo: 'mantenimiento',
        titulo: 'Viajes sin inspección',
        subtitulo: `${grupo.operador} · ${grupo.viajes.length} viajes`,
        detalle: resumirLista(nomenclaturas),
        created_at: ultimo.creation_date,
        destino: { ruta: '/mantenimiento?pestana=inspecciones&sub=sin-inspeccion' },
      };
    });
};

const horaCorta = (texto) => {
  const [fecha, hora = ''] = String(texto).split(/[ T]/);
  const [, mes, dia] = fecha.split('-');
  return mes && dia ? `${dia}/${mes}${hora ? ` ${hora.slice(0, 5)}` : ''}` : '';
};

export const avisosDeProgramacion = (programaciones, vistas, ahora) => {
  const ahoraLocal = fechaLocal(ahora);
  const nuevasVistas = {};
  const avisos = programaciones.map((p) => {
    const creado = vistas[p.id] || ahoraLocal;
    nuevasVistas[p.id] = creado;
    return {
      id: `programacion-${p.id}`,
      categoria: CATEGORIA.VIAJE_PROGRAMADO,
      tipo: 'programacion',
      titulo: 'Viaje programado',
      subtitulo: [
        p.nombre_compania || p.destino,
        p.truck_unidad ? `Camión ${p.truck_unidad}` : '',
        p.driver_nombre,
      ]
        .filter(Boolean)
        .join(' · '),
      detalle: [p.destino && p.nombre_compania ? p.destino : '', p.salida ? `Sale ${horaCorta(p.salida)}` : '']
        .filter(Boolean)
        .join(' · '),
      created_at: creado,
      destino: { ruta: '/admin-trips', pestanaViajes: 4 },
    };
  });
  return { avisos, vistas: nuevasVistas };
};

export const nombreDeDocumento = (tipo) => String(tipo || '').replace(/_/g, ' ').trim().toUpperCase();

export const documentosDeViaje = (viaje) =>
  (viaje.etapas || []).flatMap((etapa) => [
    ...(etapa.documentos_adjuntos || []).map((d) => ({ id: String(d.document_id), tipo: d.tipo_documento })),
    ...(etapa.stops_in_transit || [])
      .filter((parada) => parada.bl_firmado_doc?.document_id)
      .map((parada) => ({ id: String(parada.bl_firmado_doc.document_id), tipo: 'bl_firmado' })),
  ]);

export const faltantesDeViaje = (viaje) =>
  (viaje.etapas || []).flatMap((etapa) =>
    Array.isArray(etapa.documentos_faltantes_lista) ? etapa.documentos_faltantes_lista : []
  );

const textoDeFaltantes = (viaje) => {
  const faltantes = faltantesDeViaje(viaje);
  return faltantes.length > 0
    ? `Faltan ${faltantes.length}: ${faltantes.map(nombreDeDocumento).join(', ')}`
    : 'Documentos completos';
};

export const avisosDeDespacho = (viajes) =>
  viajes.map((viaje) => ({
    id: `despacho-${viaje.trip_id}`,
    categoria: CATEGORIA.VIAJE_DESPACHO,
    tipo: 'despacho',
    titulo: `Viaje en despacho ${viaje.trip_number || ''}`.trim(),
    subtitulo: [viaje.truck_unidad ? `Camión ${viaje.truck_unidad}` : '', viaje.driver_nombre]
      .filter(Boolean)
      .join(' · '),
    detalle: textoDeFaltantes(viaje),
    created_at: viaje.creation_date,
    destino: { ruta: '/admin-trips', pestanaViajes: 1 },
  }));

export const avisosDeDocumentos = (viajes, base, ahora) => {
  const creado = fechaLocal(ahora);
  const nuevaBase = {};
  const avisos = [];

  viajes.forEach((viaje) => {
    const documentos = documentosDeViaje(viaje);
    const llave = String(viaje.trip_id);
    nuevaBase[llave] = documentos.map((d) => d.id);
    if (!base || !base[llave]) return;

    const conocidos = new Set(base[llave]);
    const agregados = documentos.filter((d) => !conocidos.has(d.id));
    if (agregados.length === 0) return;

    const nombres = agregados.map((d) => nombreDeDocumento(d.tipo)).join(', ');
    avisos.push({
      id: `documentos-${llave}-${agregados.map((d) => d.id).sort().join('-')}`,
      categoria: CATEGORIA.VIAJE_DOCUMENTOS,
      tipo: 'documentos',
      titulo:
        agregados.length === 1
          ? `Documento agregado ${viaje.trip_number || ''}`.trim()
          : `${agregados.length} documentos agregados ${viaje.trip_number || ''}`.trim(),
      subtitulo: nombres,
      detalle: textoDeFaltantes(viaje),
      created_at: creado,
      destino: { ruta: '/admin-trips', pestanaViajes: 1 },
    });
  });

  return { avisos, base: nuevaBase };
};

export const LARGO_COMENTARIO_AVISO = 140;

export const fechaUtcALocal = (fechaUtc, zona = ZONA_AVISOS) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(fechaUtc || ''));
  if (!m) return '';
  const r = relojEnZona(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])), zona);
  return `${r.anio}-${dosDigitos(r.mes)}-${dosDigitos(r.dia)} ${dosDigitos(r.hora)}:${dosDigitos(r.minuto)}:${dosDigitos(r.segundo)}`;
};

export const HORAS_DEL_SERVIDOR = -7;

export const fechaServidorALocal = (fecha, zona = ZONA_AVISOS) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(fecha || ''));
  if (!m) return String(fecha || '');
  const utc = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - HORAS_DEL_SERVIDOR, +m[5], +m[6]));
  return fechaUtcALocal(utc.toISOString().slice(0, 19), zona);
};

const agruparPorViaje = (notificaciones) => {
  const grupos = new Map();
  notificaciones.forEach((n) => {
    const llave = n.trip_id ? `viaje-${n.trip_id}` : `aviso-${n.id}`;
    grupos.set(llave, [...(grupos.get(llave) ?? []), n]);
  });
  return [...grupos.values()];
};

export const avisosDeBL = (notificaciones) =>
  agruparPorViaje(notificaciones).map((grupo) => {
    const ultimo = grupo.reduce((a, b) => (Number(b.id) > Number(a.id) ? b : a));
    return { ...ultimo, documentos: grupo.length, created_at: fechaServidorALocal(ultimo.created_at) };
  });

export const anunciosDeBL = (notificaciones) =>
  agruparPorViaje(notificaciones).map((grupo) =>
    grupo.length === 1 ? grupo[0].Mensaje : `${grupo[0].Mensaje} (${grupo.length} archivos)`
  );

const recortar = (texto, largo) => (texto.length > largo ? `${texto.slice(0, largo - 1).trimEnd()}…` : texto);

const autorDeComentario = (c) => {
  if (c.autor) return c.autor;
  return String(c.app || '').toLowerCase().startsWith('movil') ? 'Desde el celular' : 'Sin usuario';
};

export const avisosDeComentarios = (comentarios, { usuarioId } = {}) =>
  comentarios
    .filter((c) => c.comentario && !(usuarioId && String(c.usuario_id) === String(usuarioId)))
    .map((c) => {
      const viaje = c.nomenclatura || (c.trip_id ? `viaje ${c.trip_id}` : 'viaje');
      const etapa = c.stage_number ? ` · Etapa ${c.stage_number}` : '';
      return {
        id: `comentario-${c.id}`,
        categoria: CATEGORIA.VIAJE_COMENTARIO,
        tipo: 'comentario',
        titulo: `${c.nuevo ? 'Comentario nuevo' : 'Comentario cambiado'} ${viaje}${etapa}`,
        subtitulo: `«${recortar(String(c.comentario).replace(/\s+/g, ' ').trim(), LARGO_COMENTARIO_AVISO)}»`,
        detalle: [autorDeComentario(c), c.nuevo || !c.anterior ? '' : `Antes: «${recortar(String(c.anterior).replace(/\s+/g, ' ').trim(), 60)}»`]
          .filter(Boolean)
          .join(' · '),
        created_at: fechaUtcALocal(c.fecha_utc),
        destino: { ruta: c.trip_id ? `/edit-trip/${c.trip_id}` : '/admin-trips' },
      };
    });

export const avisosSinDiesel = (viajes) =>
  viajes.map((v) => ({
    id: `sin-diesel-${v.trip_id}`,
    categoria: CATEGORIA.VIAJE_SIN_DIESEL,
    tipo: 'sin_diesel',
    titulo: `Viaje sin diesel ${v.nomenclatura || `#${v.trip_id}`}`,
    subtitulo: [v.camion ? `Camión ${v.camion}` : '', v.operador].filter(Boolean).join(' · ') || 'Sin camión ni operador',
    detalle: `Pasó a Almost Over sin ninguna carga de diesel${v.autor ? ` · ${v.autor}` : ''}`,
    created_at: fechaUtcALocal(v.fecha_utc),
    destino: { ruta: `/detalle-diesel/${v.trip_id}` },
  }));

export const DIAS_POR_VENCER = 30;

export const MODULOS_DE_DOCUMENTOS = {
  ima: { nombre: 'IMA', ruta: '/ima-manager' },
  conductores: { nombre: 'Conductores', ruta: '/admin-drivers' },
  camiones: { nombre: 'Camiones', ruta: '/admin-trucks' },
  cajas: { nombre: 'Cajas', ruta: '/admin-trailers' },
};

const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}/;

const diaUTC = (texto) => {
  const [anio, mes, dia] = texto.slice(0, 10).split('-').map(Number);
  return Date.UTC(anio, mes - 1, dia);
};

const diasEntre = (desde, hasta) => Math.round((diaUTC(hasta) - diaUTC(desde)) / 86400000);

const fechaCorta = (texto) => {
  const [anio, mes, dia] = texto.slice(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
};

export const documentosDeModulo = (modulo, requisitos, elementos) => {
  const conVencimiento = (requisitos || []).filter(
    (r) => String(r.tiene_vencimiento) === '1' && String(r.activo ?? '1') === '1'
  );
  return (elementos || []).flatMap((elemento) =>
    conVencimiento.flatMap((requisito) => {
      const doc = elemento.docs?.[requisito.key_name];
      const vencimiento = String(doc?.fecha_vencimiento || '');
      if (!doc?.url_pdf || !FECHA_VALIDA.test(vencimiento) || vencimiento.startsWith('0000')) return [];
      return [
        {
          modulo,
          duenoId: String(elemento.id),
          dueno: elemento.nombre,
          clave: requisito.key_name,
          documento: String(requisito.label || requisito.key_name).trim(),
          vencimiento: vencimiento.slice(0, 10),
        },
      ];
    })
  );
};

export const documentosConVencimiento = ({ ima, conductores, camiones, cajas }) => [
  ...documentosDeModulo('ima', ima?.requisitos, ima ? [{ id: 'ima', nombre: 'IMA Express', docs: ima.valores }] : []),
  ...documentosDeModulo(
    'conductores',
    conductores?.requisitos,
    (conductores?.drivers || [])
      .filter((d) => (d.estado || 'Activo') === 'Activo')
      .map((d) => ({ id: d.driver_id, nombre: d.nombre, docs: d.docs }))
  ),
  ...documentosDeModulo(
    'camiones',
    camiones?.requisitos,
    (camiones?.trucks || []).map((t) => ({ id: t.truck_id, nombre: `Camión ${t.unidad}`, docs: t.docs }))
  ),
  ...documentosDeModulo(
    'cajas',
    cajas?.requisitos,
    (cajas?.cajas || []).map((c) => ({ id: c.caja_id, nombre: `Caja ${c.no_caja}`, docs: c.docs }))
  ),
];

export const estadoDeVencimiento = (vencimiento, hoy) => {
  const dias = diasEntre(hoy, vencimiento);
  if (dias < 0) return { estado: 'vencido', dias };
  if (dias <= DIAS_POR_VENCER) return { estado: 'por_vencer', dias };
  return { estado: 'vigente', dias };
};

export const avisosDeVencimientos = (documentos, corte) =>
  documentos.flatMap((doc) => {
    const { estado, dias } = estadoDeVencimiento(doc.vencimiento, corte.fecha);
    const diasDesdeElAviso = estado === 'vencido' ? -dias - 1 : DIAS_POR_VENCER - dias;
    if (estado === 'vigente' || diasDesdeElAviso >= DIAS_DE_AVISO) return [];

    const modulo = MODULOS_DE_DOCUMENTOS[doc.modulo];
    const vencido = estado === 'vencido';
    return [
      {
        id: `${vencido ? 'doc-vencido' : 'doc-por-vencer'}-${doc.modulo}-${doc.duenoId}-${doc.clave}-${doc.vencimiento}`,
        categoria: vencido ? CATEGORIA.DOC_VENCIDO : CATEGORIA.DOC_POR_VENCER,
        tipo: vencido ? 'doc_vencido' : 'doc_por_vencer',
        titulo: `${vencido ? 'Documento vencido' : 'Documento por vencer'} · ${doc.documento}`,
        subtitulo: `${modulo.nombre} · ${doc.dueno}`,
        detalle: vencido
          ? `Venció el ${fechaCorta(doc.vencimiento)}`
          : `Vence el ${fechaCorta(doc.vencimiento)} (${dias === 0 ? 'hoy' : `en ${plural(dias, 'día', 'días')}`})`,
        created_at: fechaLocal(new Date(corte.momento.getTime() - diasDesdeElAviso * 86400000)),
        destino: { ruta: modulo.ruta },
      },
    ];
  });

export const corteSemanal = (ahora, opciones) => {
  const corte = corteDiario(ahora, opciones);
  const diasDesdeElLunes = (new Date(diaUTC(corte.fecha)).getUTCDay() + 6) % 7;
  return {
    fecha: new Date(diaUTC(corte.fecha) - diasDesdeElLunes * 86400000).toISOString().slice(0, 10),
    momento: new Date(corte.momento.getTime() - diasDesdeElLunes * 86400000),
  };
};

export const resumenSemanalDeDocumentos = (documentos, semana, hoy) => {
  const conteo = Object.keys(MODULOS_DE_DOCUMENTOS).map((id) => {
    const delModulo = documentos.filter((d) => d.modulo === id).map((d) => estadoDeVencimiento(d.vencimiento, hoy).estado);
    return {
      id,
      vencidos: delModulo.filter((e) => e === 'vencido').length,
      porVencer: delModulo.filter((e) => e === 'por_vencer').length,
    };
  });
  const vencidos = conteo.reduce((suma, m) => suma + m.vencidos, 0);
  const porVencer = conteo.reduce((suma, m) => suma + m.porVencer, 0);
  if (vencidos + porVencer === 0) return [];

  return [
    {
      id: `doc-semanal-${semana.fecha}`,
      categoria: CATEGORIA.DOC_SEMANAL,
      tipo: 'doc_semanal',
      titulo: 'Resumen semanal de documentos',
      subtitulo: `${plural(vencidos, 'vencido', 'vencidos')} · ${porVencer} por vencer`,
      detalle: conteo
        .filter((m) => m.vencidos + m.porVencer > 0)
        .map((m) => {
          const partes = [
            m.vencidos ? plural(m.vencidos, 'vencido', 'vencidos') : '',
            m.porVencer ? `${m.porVencer} por vencer` : '',
          ].filter(Boolean);
          return `${MODULOS_DE_DOCUMENTOS[m.id].nombre}: ${partes.join(', ')}`;
        })
        .join(' · '),
      created_at: fechaLocal(semana.momento),
      destino: { ruta: MODULOS_DE_DOCUMENTOS.ima.ruta },
    },
  ];
};

export const recortarAvisos = (avisos, ahora, maximo = 60) => {
  const limite = fechaLocal(new Date(ahora.getTime() - DIAS_DE_AVISO * 86400000));
  return avisos.filter((a) => String(a.created_at) >= limite).slice(0, maximo);
};

export const nombreDePersona = (persona) => persona?.name || persona?.user || 'Sin nombre';

export const personasDeListas = (listas, disponibles = []) => {
  const porId = new Map();
  [...Object.values(listas).flatMap((lista) => lista || []), ...disponibles].forEach((persona) => {
    const id = String(persona.id);
    if (!porId.has(id)) porId.set(id, { id, name: persona.name || '', user: persona.user || '' });
  });
  return [...porId.values()].sort(
    (a, b) =>
      nombreDePersona(a).localeCompare(nombreDePersona(b), 'es', { sensitivity: 'base' }) ||
      a.user.localeCompare(b.user)
  );
};

export const buscarPersonas = (personas, texto) => {
  const buscado = String(texto || '').trim().toLowerCase();
  if (!buscado) return personas;
  return personas.filter(
    (p) => nombreDePersona(p).toLowerCase().includes(buscado) || p.user.toLowerCase().includes(buscado)
  );
};
