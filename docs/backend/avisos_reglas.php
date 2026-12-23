<?php
// Reglas de los avisos de la campana.
//
// Funciones puras: reciben los datos y devuelven la lista de avisos, sin base ni red. Son
// las mismas de `src/utils/avisos.js` y `solicitudesGastos.js` de la app, con los mismos
// identificadores. Si se cambia una regla aquí, hay que cambiarla allá: la app la usa
// cuando el servidor deja de generar.

const ZONA_AVISOS = 'America/Monterrey';
const HORA_CORTE = 10;
const DIAS_DE_AVISO = 14;
const DIAS_POR_VENCER = 30;
const MAXIMO_DE_DOCUMENTOS = 60;

const MODULOS_DE_DOCUMENTOS = [
    'ima'         => ['IMA', '/ima-manager'],
    'conductores' => ['Conductores', '/admin-drivers'],
    'camiones'    => ['Camiones', '/admin-trucks'],
    'cajas'       => ['Cajas', '/admin-trailers'],
];

const DOCUMENTOS_DE_SAFETY = [
    ['libro_electronico', 'safety_libro', 'Libro electrónico'],
    ['reporte_diesel', 'safety_diesel', 'Reporte Diesel'],
    ['reporte_pcmiller', 'safety_pcmiller', 'Reporte PC Miller'],
];

// ── Textos ───────────────────────────────────────────────────────────────────

function hayValor($v) {
    return $v !== null && $v !== '' && $v !== false && $v !== 0;
}

function unir($partes, $con = ' · ') {
    return implode($con, array_filter($partes, 'hayValor'));
}

function plural($n, $uno, $varios) {
    return $n . ' ' . ($n === 1 ? $uno : $varios);
}

function enUnaLinea($texto) {
    return trim(preg_replace('/\s+/u', ' ', (string)$texto));
}

function recortarTexto($texto, $largo) {
    return mb_strlen($texto) > $largo ? rtrim(mb_substr($texto, 0, $largo - 1)) . '…' : $texto;
}

function nombreDeDocumento($tipo) {
    return mb_strtoupper(trim(str_replace('_', ' ', (string)$tipo)));
}

function llaveDeOperador($nombre) {
    $plano = strtr(mb_strtolower((string)$nombre), [
        'á' => 'a', 'à' => 'a', 'ä' => 'a', 'â' => 'a', 'ã' => 'a', 'é' => 'e', 'è' => 'e', 'ë' => 'e', 'ê' => 'e',
        'í' => 'i', 'ì' => 'i', 'ï' => 'i', 'î' => 'i', 'ó' => 'o', 'ò' => 'o', 'ö' => 'o', 'ô' => 'o', 'õ' => 'o',
        'ú' => 'u', 'ù' => 'u', 'ü' => 'u', 'û' => 'u', 'ñ' => 'n', 'ç' => 'c', "\u{0301}" => '', "\u{0303}" => '', "\u{0308}" => '',
    ]);
    return trim(preg_replace('/[^a-z0-9]+/', '-', $plano), '-');
}

// ── Fechas ───────────────────────────────────────────────────────────────────

function enOficina(DateTimeImmutable $momento) {
    return $momento->setTimezone(new DateTimeZone(ZONA_AVISOS));
}

function textoDeFecha(DateTimeImmutable $momento) {
    return enOficina($momento)->format('Y-m-d H:i:s');
}

function utcAOficina($fecha) {
    if (!preg_match('/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/', (string)$fecha, $m)) return '';
    return textoDeFecha(new DateTimeImmutable($m[0], new DateTimeZone('UTC')));
}

// Las 10:00 más recientes en la oficina.
function corteDiario(DateTimeImmutable $ahora) {
    $local = enOficina($ahora);
    $corte = $local->setTime(HORA_CORTE, 0, 0);
    return $local < $corte ? $corte->modify('-1 day') : $corte;
}

function corteSemanal(DateTimeImmutable $ahora) {
    $corte = corteDiario($ahora);
    return $corte->modify('-' . ((int)$corte->format('N') - 1) . ' days');
}

function diasEntre($desde, $hasta) {
    $utc = new DateTimeZone('UTC');
    $a = new DateTimeImmutable(substr($desde, 0, 10), $utc);
    $b = new DateTimeImmutable(substr($hasta, 0, 10), $utc);
    return (int)round(($b->getTimestamp() - $a->getTimestamp()) / 86400);
}

function fechaCorta($fecha) {
    [$anio, $mes, $dia] = explode('-', substr($fecha, 0, 10));
    return "$dia/$mes/$anio";
}

function horaCorta($texto) {
    $partes = preg_split('/[ T]/', (string)$texto);
    $fecha = explode('-', $partes[0]);
    if (count($fecha) < 3 || $fecha[1] === '' || $fecha[2] === '') return '';
    return $fecha[2] . '/' . $fecha[1] . (hayValor($partes[1] ?? '') ? ' ' . substr($partes[1], 0, 5) : '');
}

// ── Diario a las 10:00 ───────────────────────────────────────────────────────

function avisosDeDiesel($viajes, DateTimeImmutable $corte) {
    $avisos = [];
    foreach ([
        ['state_pending_count', 'diesel-state', 'diesel_state', 'State pending', 'estado pendiente', 'estados pendientes'],
        ['fleetone_pending_count', 'diesel-fleetone', 'diesel_fleetone', 'Fleet One pending', 'ticket pendiente', 'tickets pendientes'],
    ] as [$campo, $clave, $categoria, $titulo, $uno, $varios]) {
        $pendientes = array_filter(array_map(function ($v) use ($campo) { return (int)($v[$campo] ?? 0); }, $viajes), function ($n) { return $n > 0; });
        if (!$pendientes) continue;
        $avisos[] = [
            'id' => $clave . '-' . $corte->format('Y-m-d'),
            'categoria' => $categoria,
            'tipo' => 'diesel',
            'titulo' => $titulo,
            'subtitulo' => plural(array_sum($pendientes), $uno, $varios) . ' en ' . plural(count($pendientes), 'viaje', 'viajes'),
            'created_at' => textoDeFecha($corte),
            'destino' => ['ruta' => '/admin-diesel', 'estado' => ['tabValue' => 0]],
        ];
    }
    return $avisos;
}

function avisosDeSafety($viajes, DateTimeImmutable $corte) {
    $avisos = [];
    foreach (DOCUMENTOS_DE_SAFETY as [$campo, $categoria, $nombre]) {
        $faltan = count(array_filter($viajes, function ($v) use ($campo) { return !hayValor($v[$campo] ?? null); }));
        if ($faltan === 0) continue;
        $avisos[] = [
            'id' => $categoria . '-' . $corte->format('Y-m-d'),
            'categoria' => $categoria,
            'tipo' => 'safety',
            'titulo' => "$nombre pendiente",
            'subtitulo' => plural($faltan, 'viaje', 'viajes') . " sin $nombre",
            'created_at' => textoDeFecha($corte),
            'destino' => ['ruta' => '/safety'],
        ];
    }
    return $avisos;
}

function documentosDeModulo($modulo, $requisitos, $elementos) {
    $documentos = [];
    foreach ($elementos as [$id, $nombre, $docs]) {
        foreach ($requisitos ?: [] as $r) {
            if ((string)($r['tiene_vencimiento'] ?? '') !== '1' || (string)($r['activo'] ?? '1') !== '1') continue;
            $doc = is_array($docs) ? ($docs[$r['key_name']] ?? null) : null;
            $vence = (string)($doc['fecha_vencimiento'] ?? '');
            if (!hayValor($doc['url_pdf'] ?? null) || !preg_match('/^\d{4}-\d{2}-\d{2}/', $vence) || strpos($vence, '0000') === 0) continue;
            $documentos[] = [
                'modulo' => $modulo,
                'duenoId' => (string)$id,
                'dueno' => $nombre,
                'clave' => $r['key_name'],
                'documento' => trim((string)(hayValor($r['label'] ?? null) ? $r['label'] : $r['key_name'])),
                'vencimiento' => substr($vence, 0, 10),
            ];
        }
    }
    return $documentos;
}

function documentosConVencimiento($ima, $conductores, $camiones, $cajas) {
    $activos = array_filter($conductores['drivers'] ?? [], function ($d) {
        return (hayValor($d['estado'] ?? null) ? $d['estado'] : 'Activo') === 'Activo';
    });
    return array_merge(
        documentosDeModulo('ima', $ima['requisitos'] ?? [], [['ima', 'IMA Express', $ima['valores'] ?? []]]),
        documentosDeModulo('conductores', $conductores['requisitos'] ?? [], array_map(function ($d) {
            return [$d['driver_id'], $d['nombre'], $d['docs'] ?? []];
        }, $activos)),
        documentosDeModulo('camiones', $camiones['requisitos'] ?? [], array_map(function ($t) {
            return [$t['truck_id'], 'Camión ' . $t['unidad'], $t['docs'] ?? []];
        }, $camiones['trucks'] ?? [])),
        documentosDeModulo('cajas', $cajas['requisitos'] ?? [], array_map(function ($c) {
            return [$c['caja_id'], 'Caja ' . $c['no_caja'], $c['docs'] ?? []];
        }, $cajas['cajas'] ?? []))
    );
}

function estadoDeVencimiento($vence, $hoy) {
    $dias = diasEntre($hoy, $vence);
    return [$dias < 0 ? 'vencido' : ($dias <= DIAS_POR_VENCER ? 'por_vencer' : 'vigente'), $dias];
}

function avisosDeVencimientos($documentos, DateTimeImmutable $corte) {
    $avisos = [];
    foreach ($documentos as $doc) {
        [$estado, $dias] = estadoDeVencimiento($doc['vencimiento'], $corte->format('Y-m-d'));
        $vencido = $estado === 'vencido';
        $desdeElAviso = $vencido ? -$dias - 1 : DIAS_POR_VENCER - $dias;
        if ($estado === 'vigente' || $desdeElAviso >= DIAS_DE_AVISO) continue;
        [$modulo, $ruta] = MODULOS_DE_DOCUMENTOS[$doc['modulo']];
        $avisos[] = [
            'id' => implode('-', [$vencido ? 'doc-vencido' : 'doc-por-vencer', $doc['modulo'], $doc['duenoId'], $doc['clave'], $doc['vencimiento']]),
            'categoria' => $vencido ? 'doc_vencido' : 'doc_por_vencer',
            'tipo' => $vencido ? 'doc_vencido' : 'doc_por_vencer',
            'titulo' => ($vencido ? 'Documento vencido' : 'Documento por vencer') . ' · ' . $doc['documento'],
            'subtitulo' => "$modulo · {$doc['dueno']}",
            'detalle' => $vencido
                ? 'Venció el ' . fechaCorta($doc['vencimiento'])
                : 'Vence el ' . fechaCorta($doc['vencimiento']) . ' (' . ($dias === 0 ? 'hoy' : 'en ' . plural($dias, 'día', 'días')) . ')',
            'created_at' => textoDeFecha($corte->modify("-$desdeElAviso days")),
            'destino' => ['ruta' => $ruta],
        ];
    }
    return $avisos;
}

function resumenSemanalDeDocumentos($documentos, DateTimeImmutable $semana, $hoy) {
    $vencidos = 0;
    $porVencer = 0;
    $detalle = [];
    foreach (MODULOS_DE_DOCUMENTOS as $id => [$nombre]) {
        $cuenta = ['vencido' => 0, 'por_vencer' => 0, 'vigente' => 0];
        foreach ($documentos as $d) {
            if ($d['modulo'] === $id) $cuenta[estadoDeVencimiento($d['vencimiento'], $hoy)[0]]++;
        }
        $vencidos += $cuenta['vencido'];
        $porVencer += $cuenta['por_vencer'];
        if ($cuenta['vencido'] + $cuenta['por_vencer'] === 0) continue;
        $detalle[] = "$nombre: " . unir([
            $cuenta['vencido'] ? plural($cuenta['vencido'], 'vencido', 'vencidos') : '',
            $cuenta['por_vencer'] ? "{$cuenta['por_vencer']} por vencer" : '',
        ], ', ');
    }
    if ($vencidos + $porVencer === 0) return [];
    return [[
        'id' => 'doc-semanal-' . $semana->format('Y-m-d'),
        'categoria' => 'doc_semanal',
        'tipo' => 'doc_semanal',
        'titulo' => 'Resumen semanal de documentos',
        'subtitulo' => plural($vencidos, 'vencido', 'vencidos') . " · $porVencer por vencer",
        'detalle' => implode(' · ', $detalle),
        'created_at' => textoDeFecha($semana),
        'destino' => ['ruta' => '/ima-manager'],
    ]];
}

// ── Mantenimiento ────────────────────────────────────────────────────────────

function avisosSinFallas($inspecciones, $nomenclaturas, DateTimeImmutable $ahora) {
    $limite = substr(textoDeFecha($ahora->modify('-' . DIAS_DE_AVISO . ' days')), 0, 10);
    $avisos = [];
    foreach ($inspecciones as $f) {
        if (substr((string)($f['fecha_creacion'] ?? ''), 0, 10) < $limite) continue;
        $viaje = $nomenclaturas[(string)$f['viaje_id']] ?? '';
        if ($viaje === '') $viaje = unir([$f['trip_number'] ?? '', $f['country_code'] ?? '', $f['trip_year'] ?? ''], '-');
        $avisos[] = [
            'id' => 'sin-fallas-' . $f['cl_final_id'],
            'categoria' => 'sin_fallas',
            'tipo' => 'mantenimiento',
            'titulo' => trim("Inspección sin fallas $viaje"),
            'subtitulo' => unir([
                hayValor($f['no_camion'] ?? null) ? "Camión {$f['no_camion']}" : '',
                hayValor($f['no_caja'] ?? null) ? "Caja {$f['no_caja']}" : '',
                $f['operador'] ?? '',
            ]),
            'created_at' => $f['fecha_creacion'],
            'destino' => ['ruta' => '/mantenimiento?pestana=inspecciones&sub=sin-fallas'],
        ];
    }
    return $avisos;
}

function avisosSinInspeccion($viajes, $operadoresActivos) {
    $activos = array_flip(array_map('llaveDeOperador', $operadoresActivos));
    $grupos = [];
    foreach ($viajes as $v) {
        $operador = trim((string)($v['operador'] ?? ''));
        if ($operador === '') continue;
        $llave = llaveDeOperador($operador);
        if ($activos && !isset($activos[$llave])) continue;
        $grupos[$llave]['operador'] = $grupos[$llave]['operador'] ?? $operador;
        $grupos[$llave]['viajes'][] = $v;
    }
    $avisos = [];
    foreach ($grupos as $llave => $g) {
        $cuantos = count($g['viajes']);
        if ($cuantos < 2) continue;
        $ultimo = $g['viajes'][0];
        foreach ($g['viajes'] as $v) {
            if (strcmp((string)($v['creation_date'] ?? ''), (string)($ultimo['creation_date'] ?? '')) > 0) $ultimo = $v;
        }
        $viajesTexto = array_values(array_filter(array_column($g['viajes'], 'nomenclatura'), 'hayValor'));
        $detalle = implode(', ', array_slice($viajesTexto, 0, 3));
        if (count($viajesTexto) > 3) $detalle .= ' y ' . (count($viajesTexto) - 3) . ' más';
        $avisos[] = [
            'id' => "sin-inspeccion-$llave-v" . ($ultimo['viaje_id'] ?? $ultimo['nomenclatura'] ?? ''),
            'categoria' => 'sin_inspeccion',
            'tipo' => 'mantenimiento',
            'titulo' => 'Viajes sin inspección',
            'subtitulo' => "{$g['operador']} · $cuantos viajes",
            'detalle' => $detalle,
            'created_at' => $ultimo['creation_date'] ?? null,
            'destino' => ['ruta' => '/mantenimiento?pestana=inspecciones&sub=sin-inspeccion'],
        ];
    }
    return $avisos;
}

// ── Viajes ───────────────────────────────────────────────────────────────────

function avisosDeProgramacion($programaciones, DateTimeImmutable $ahora) {
    return array_map(function ($p) use ($ahora) {
        $compania = $p['nombre_compania'] ?? '';
        $destino = $p['destino'] ?? '';
        return [
            'id' => 'programacion-' . $p['id'],
            'categoria' => 'viaje_programado',
            'tipo' => 'programacion',
            'titulo' => 'Viaje programado',
            'subtitulo' => unir([
                hayValor($compania) ? $compania : $destino,
                hayValor($p['truck_unidad'] ?? null) ? "Camión {$p['truck_unidad']}" : '',
                $p['driver_nombre'] ?? '',
            ]),
            'detalle' => unir([
                hayValor($destino) && hayValor($compania) ? $destino : '',
                hayValor($p['salida'] ?? null) ? 'Sale ' . horaCorta($p['salida']) : '',
            ]),
            'created_at' => textoDeFecha($ahora),
            'destino' => ['ruta' => '/admin-trips', 'pestanaViajes' => 4],
        ];
    }, $programaciones);
}

function documentosDeViaje($viaje) {
    $documentos = [];
    foreach ($viaje['etapas'] ?? [] as $etapa) {
        foreach ($etapa['documentos_adjuntos'] ?? [] as $d) {
            $documentos[] = ['id' => (string)$d['document_id'], 'tipo' => $d['tipo_documento'] ?? ''];
        }
        foreach ($etapa['stops_in_transit'] ?? [] as $parada) {
            $id = $parada['bl_firmado_doc']['document_id'] ?? null;
            if (hayValor($id)) $documentos[] = ['id' => (string)$id, 'tipo' => 'bl_firmado'];
        }
    }
    return $documentos;
}

function textoDeFaltantes($viaje) {
    $faltan = [];
    foreach ($viaje['etapas'] ?? [] as $etapa) {
        $lista = $etapa['documentos_faltantes_lista'] ?? null;
        if (is_array($lista)) $faltan = array_merge($faltan, array_values($lista));
    }
    return $faltan ? 'Faltan ' . count($faltan) . ': ' . implode(', ', array_map('nombreDeDocumento', $faltan)) : 'Documentos completos';
}

function avisosDeDespacho($viajes) {
    return array_map(function ($v) {
        return [
            'id' => 'despacho-' . $v['trip_id'],
            'categoria' => 'viaje_despacho',
            'tipo' => 'despacho',
            'titulo' => trim('Viaje en despacho ' . ($v['trip_number'] ?? '')),
            'subtitulo' => unir([hayValor($v['truck_unidad'] ?? null) ? "Camión {$v['truck_unidad']}" : '', $v['driver_nombre'] ?? '']),
            'detalle' => textoDeFaltantes($v),
            'created_at' => $v['creation_date'] ?? null,
            'destino' => ['ruta' => '/admin-trips', 'pestanaViajes' => 1],
        ];
    }, $viajes);
}

// `$base` son los documentos que ya se conocían de cada viaje; null la primera vez.
function avisosDeDocumentos($viajes, $base, DateTimeImmutable $ahora) {
    $avisos = [];
    $nueva = [];
    foreach ($viajes as $viaje) {
        $documentos = documentosDeViaje($viaje);
        $llave = (string)$viaje['trip_id'];
        $nueva[$llave] = array_column($documentos, 'id');
        if (!is_array($base) || !isset($base[$llave])) continue;

        $agregados = array_values(array_filter($documentos, function ($d) use ($base, $llave) {
            return !in_array($d['id'], $base[$llave], true);
        }));
        if (!$agregados) continue;

        $ids = array_column($agregados, 'id');
        sort($ids, SORT_STRING);
        $cuantos = count($agregados);
        $avisos[] = [
            'id' => "documentos-$llave-" . implode('-', $ids),
            'categoria' => 'viaje_documentos',
            'tipo' => 'documentos',
            'titulo' => trim(($cuantos === 1 ? 'Documento agregado ' : "$cuantos documentos agregados ") . ($viaje['trip_number'] ?? '')),
            'subtitulo' => implode(', ', array_map('nombreDeDocumento', array_column($agregados, 'tipo'))),
            'detalle' => textoDeFaltantes($viaje),
            'created_at' => textoDeFecha($ahora),
            'destino' => ['ruta' => '/admin-trips', 'pestanaViajes' => 1],
        ];
    }
    return [$avisos, $nueva];
}

function avisosDeComentarios($comentarios) {
    $avisos = [];
    foreach ($comentarios as $c) {
        if (!hayValor($c['comentario'] ?? null)) continue;
        $viaje = hayValor($c['nomenclatura'] ?? null) ? $c['nomenclatura'] : (hayValor($c['trip_id'] ?? null) ? "viaje {$c['trip_id']}" : 'viaje');
        $etapa = hayValor($c['stage_number'] ?? null) ? " · Etapa {$c['stage_number']}" : '';
        $nuevo = !empty($c['nuevo']);
        $autor = hayValor($c['autor'] ?? null) ? $c['autor'] : (stripos((string)($c['app'] ?? ''), 'movil') === 0 ? 'Desde el celular' : 'Sin usuario');
        $avisos[] = [
            'id' => 'comentario-' . $c['id'],
            'categoria' => 'viaje_comentario',
            'tipo' => 'comentario',
            'titulo' => ($nuevo ? 'Comentario nuevo' : 'Comentario cambiado') . " $viaje$etapa",
            'subtitulo' => '«' . recortarTexto(enUnaLinea($c['comentario']), 140) . '»',
            'detalle' => unir([$autor, $nuevo || !hayValor($c['anterior'] ?? null) ? '' : 'Antes: «' . recortarTexto(enUnaLinea($c['anterior']), 60) . '»']),
            'created_at' => utcAOficina($c['fecha_utc']),
            'destino' => ['ruta' => hayValor($c['trip_id'] ?? null) ? "/edit-trip/{$c['trip_id']}" : '/admin-trips'],
            'excepto' => $c['usuario_id'] ?? null,
        ];
    }
    return $avisos;
}

function avisosSinDiesel($viajes) {
    return array_map(function ($v) {
        $quien = unir([hayValor($v['camion'] ?? null) ? "Camión {$v['camion']}" : '', $v['operador'] ?? '']);
        return [
            'id' => 'sin-diesel-' . $v['trip_id'],
            'categoria' => 'viaje_sin_diesel',
            'tipo' => 'sin_diesel',
            'titulo' => 'Viaje sin diesel ' . (hayValor($v['nomenclatura'] ?? null) ? $v['nomenclatura'] : "#{$v['trip_id']}"),
            'subtitulo' => $quien === '' ? 'Sin camión ni operador' : $quien,
            'detalle' => 'Pasó a Almost Over sin ninguna carga de diesel' . (hayValor($v['autor'] ?? null) ? " · {$v['autor']}" : ''),
            'created_at' => utcAOficina($v['fecha_utc']),
            'destino' => ['ruta' => "/detalle-diesel/{$v['trip_id']}"],
        ];
    }, $viajes);
}

// ── Solicitudes para eliminar gastos ─────────────────────────────────────────

function resumenDeGasto($s) {
    $monto = $s['monto_total'] === null ? '' : number_format((float)$s['monto_total'], 2) . ($s['moneda'] === 'MXN' ? ' MXN' : ' USD');
    return unir([hayValor($s['proveedor']) ? $s['proveedor'] : $s['descripcion'], $s['fecha_gasto'], $monto]);
}

function avisosDeSolicitudesPendientes($solicitudes) {
    return array_map(function ($s) {
        $resumen = resumenDeGasto($s);
        return [
            'id' => 'solicitud-gasto-' . $s['id'],
            'categoria' => 'gasto_eliminacion',
            'tipo' => 'solicitud_eliminacion',
            'titulo' => "Solicitud para eliminar el gasto #{$s['id_gasto']}",
            'subtitulo' => $resumen === '' ? 'Gasto sin datos' : $resumen,
            'detalle' => (hayValor($s['solicitante']) ? $s['solicitante'] : 'Alguien') . ': «' . recortarTexto(enUnaLinea($s['motivo']), 90) . '»',
            'created_at' => utcAOficina($s['solicitado_en']),
            'destino' => ['ruta' => '/admin-gastos-generales', 'estado' => ['pestana' => 'solicitudes']],
            'excepto' => $s['solicitado_por'],
        ];
    }, $solicitudes);
}

function avisosDeMisSolicitudes($solicitudes) {
    return array_map(function ($s) {
        $aprobada = $s['estado'] === 'aprobada';
        return [
            'id' => 'solicitud-gasto-resuelta-' . $s['id'],
            'categoria' => 'gasto_eliminacion_resuelta',
            'tipo' => 'solicitud_resuelta',
            'titulo' => ($aprobada ? 'Se eliminó el gasto #' : 'No se eliminó el gasto #') . $s['id_gasto'],
            'subtitulo' => $aprobada ? 'Tu solicitud se aprobó' : 'Tu solicitud se rechazó',
            'detalle' => unir([$s['revisor'], hayValor($s['nota_revision']) ? '«' . recortarTexto(enUnaLinea($s['nota_revision']), 90) . '»' : ''], ': '),
            'created_at' => utcAOficina($s['revisado_en']),
            'destino' => ['ruta' => '/admin-gastos-generales'],
            'solo' => $s['solicitado_por'],
        ];
    }, $solicitudes);
}
