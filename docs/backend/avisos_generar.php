<?php
// Genera los avisos de la campana. Lo corre una tarea programada de cPanel cada 5 minutos.
//
// Consulta las mismas operaciones de solo lectura que usaba la app, aplica las reglas de
// `avisos_reglas.php` y deja el resultado en `avisos` (SQL 040). La app lo lee con
// `getMisAvisos` de `Notifications.php`.
//
// Cada fuente va por su cuenta: si una falla, conserva sus avisos, anota el error en
// `avisos_fuentes` y las demás siguen. A los 20 minutos sin éxito, la app vuelve a calcular
// esa fuente como antes.
//
// Solo corre desde la tarea programada. Con `--detalle` escribe qué hizo cada fuente; sin
// él solo escribe si algo falló, para que cPanel no mande un correo cada 5 minutos.

if (isset($_SERVER['REQUEST_METHOD'])) {
    http_response_code(404);
    exit();
}

chdir(__DIR__);
require_once __DIR__ . '/conexion.php';
require_once __DIR__ . '/avisos_reglas.php';

const API = 'https://imaexpressllc.com/API/';
const DIAS_PARA_BORRAR = 60;

function pedir($archivo, $campos) {
    $ch = curl_init(API . $archivo);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => http_build_query($campos + ['_app' => 'Avisos 1']),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT        => 40,
    ]);
    $texto = curl_exec($ch);
    $codigo = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $fallo = curl_error($ch);
    if ($texto === false || $codigo !== 200) throw new RuntimeException("$archivo no respondió ($codigo) $fallo");
    $datos = json_decode($texto, true);
    if (!is_array($datos) || ($datos['status'] ?? '') !== 'success') {
        throw new RuntimeException("$archivo: " . (is_array($datos) ? ($datos['message'] ?? 'respuesta sin éxito') : 'la respuesta no se entiende'));
    }
    return $datos;
}

function listaDe($datos, $campo) {
    if (!isset($datos[$campo]) || !is_array($datos[$campo])) throw new RuntimeException("la respuesta no trae «{$campo}»");
    return $datos[$campo];
}

function utc($cuando = 'now') {
    return (new DateTimeImmutable($cuando, new DateTimeZone('UTC')))->format('Y-m-d H:i:s');
}

function nomenclaturasDe(PDO $db, $ids) {
    $ids = array_values(array_unique(array_filter($ids, 'hayValor')));
    if (!$ids) return [];
    $marcas = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $db->prepare("SELECT trip_id, trip_number, country_code, trip_year, is_transnational, transnational_number, movement_number
                            FROM trips WHERE trip_id IN ($marcas)");
    $stmt->execute($ids);
    $mapa = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $v) {
        $movimiento = (string)$v['is_transnational'] === '1' && $v['transnational_number'] !== null && $v['movement_number'] !== null
            ? "{$v['transnational_number']}T{$v['movement_number']}" : '';
        $mapa[(string)$v['trip_id']] = unir([$v['trip_number'], $v['country_code'], $movimiento, $v['trip_year']], '-');
    }
    return $mapa;
}

function solicitudes(PDO $db, $condicion, $valores = []) {
    $stmt = $db->prepare("
        SELECT s.id, s.id_gasto, s.motivo, s.solicitado_por, s.solicitado_en, s.estado, s.revisado_en, s.nota_revision,
               sol.name AS solicitante, rev.name AS revisor, g.fecha_gasto, g.proveedor, g.descripcion, g.monto_total, g.moneda
          FROM gastos_solicitudes_eliminacion s
     LEFT JOIN gastos g ON g.id_gasto = s.id_gasto
     LEFT JOIN Users_credentials sol ON sol.id = s.solicitado_por
     LEFT JOIN Users_credentials rev ON rev.id = s.revisado_por
         WHERE $condicion");
    $stmt->execute($valores);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

// Qué hace cada fuente. Devuelve los avisos vigentes y, si aplica, la base nueva.
// `diaria`: se calcula una vez por día, con el corte de las 10:00 de la oficina.
// `fechaFija`: la fecha del aviso es cuando se vio por primera vez y no se vuelve a mover.
// `acumula`: sus avisos no se retiran al dejar de venir, sino a los 14 días.
$FUENTES = [
    'diesel' => ['diaria' => true, 'calcular' => function ($db, $ahora) {
        return [avisosDeDiesel(listaDe(pedir('formularios.php', ['op' => 'getAll_diesel']), 'id'), corteDiario($ahora))];
    }],
    'safety' => ['diaria' => true, 'calcular' => function ($db, $ahora) {
        return [avisosDeSafety(listaDe(pedir('safety.php', ['op' => 'get_safety_trips']), 'data'), corteDiario($ahora))];
    }],
    'documentos' => ['diaria' => true, 'calcular' => function ($db, $ahora) {
        $corte = corteDiario($ahora);
        $documentos = documentosConVencimiento(
            pedir('IMA_Docsv2.php', ['op' => 'getAll']),
            pedir('drivers_v2.php', ['op' => 'getInitData']),
            pedir('trucks_v2.php', ['op' => 'getInitData']),
            pedir('cajas_v2.php', ['op' => 'getInitData'])
        );
        return [array_merge(
            avisosDeVencimientos($documentos, $corte),
            resumenSemanalDeDocumentos($documentos, corteSemanal($ahora), $corte->format('Y-m-d'))
        )];
    }],
    'mantenimiento' => ['calcular' => function ($db, $ahora) {
        $sinFallas = listaDe(pedir('mtto.php', ['op' => 'getSinFallas']), 'inspecciones');
        $sinInspeccion = listaDe(pedir('mtto.php', ['op' => 'getSinInspeccion']), 'viajes');
        $activos = listaDe(pedir('drivers.php', ['op' => 'getDriversActivosComplete']), 'drivers');
        return [array_merge(
            avisosSinFallas($sinFallas, nomenclaturasDe($db, array_column($sinFallas, 'viaje_id')), $ahora),
            avisosSinInspeccion($sinInspeccion, array_column($activos, 'nombre'))
        )];
    }],
    'programacion' => ['fechaFija' => true, 'calcular' => function ($db, $ahora) {
        return [avisosDeProgramacion(listaDe(pedir('Programacion_viajes.php', ['op' => 'getAll']), 'data'), $ahora)];
    }],
    'despacho' => ['calcular' => function () {
        return [avisosDeDespacho(viajesEnDespacho())];
    }],
    'documentos-viaje' => ['fechaFija' => true, 'acumula' => true, 'calcular' => function ($db, $ahora, $base) {
        return avisosDeDocumentos(viajesEnDespacho(), $base, $ahora);
    }],
    'comentarios' => ['calcular' => function () {
        return [avisosDeComentarios(listaDe(pedir('Notifications.php', ['op' => 'getComentariosViaje']), 'comentarios'))];
    }],
    'sin-diesel' => ['calcular' => function () {
        return [avisosSinDiesel(listaDe(pedir('Notifications.php', ['op' => 'getViajesSinDiesel']), 'viajes'))];
    }],
    'solicitudes-gastos' => ['calcular' => function ($db) {
        return [avisosDeSolicitudesPendientes(solicitudes($db, "s.estado = 'pendiente'"))];
    }],
    'mis-solicitudes-gastos' => ['calcular' => function ($db) {
        return [avisosDeMisSolicitudes(solicitudes($db, "s.estado IN ('aprobada', 'rechazada') AND s.revisado_en >= ?", [utc('-14 days')]))];
    }],
];

function viajesEnDespacho() {
    static $viajes = null;
    if ($viajes === null) {
        $viajes = listaDe(pedir('new_tripsv2.php', [
            'op' => 'getPaginated', 'page' => 0, 'limit' => 100, 'tabValue' => 1, 'filterDirection' => 'All', 'user_id' => 0, 'user_type' => 'Admin',
        ]), 'trips');
    }
    return $viajes;
}

function guardarAvisos(PDO $db, $fuente, $avisos, $config, DateTimeImmutable $ahora) {
    $ya = utc();
    $fecha = empty($config['fechaFija']) ? 'fecha = VALUES(fecha),' : '';
    $guardar = $db->prepare("
        INSERT INTO avisos (clave, fuente, categoria, tipo, titulo, subtitulo, detalle, destino, fecha, solo_usuario, excepto_usuario, vigente, creado_en, actualizado_en)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        ON DUPLICATE KEY UPDATE
            fuente = VALUES(fuente), categoria = VALUES(categoria), tipo = VALUES(tipo), titulo = VALUES(titulo),
            subtitulo = VALUES(subtitulo), detalle = VALUES(detalle), destino = VALUES(destino), $fecha
            solo_usuario = VALUES(solo_usuario), excepto_usuario = VALUES(excepto_usuario),
            vigente = 1, actualizado_en = VALUES(actualizado_en)");
    foreach ($avisos as $a) {
        $guardar->execute([
            mb_substr($a['id'], 0, 190), $fuente, $a['categoria'], $a['tipo'],
            mb_substr($a['titulo'], 0, 255), mb_substr($a['subtitulo'] ?? '', 0, 255), mb_substr($a['detalle'] ?? '', 0, 1000),
            json_encode($a['destino'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            hayValor($a['created_at'] ?? null) ? $a['created_at'] : null,
            $a['solo'] ?? null, $a['excepto'] ?? null, $ya, $ya,
        ]);
    }

    if (!empty($config['acumula'])) {
        $db->prepare('UPDATE avisos SET vigente = 0 WHERE fuente = ? AND vigente = 1 AND fecha < ?')
           ->execute([$fuente, textoDeFecha($ahora->modify('-' . DIAS_DE_AVISO . ' days'))]);
        return;
    }
    $ids = array_column($avisos, 'id');
    $menos = $ids ? ' AND clave NOT IN (' . implode(',', array_fill(0, count($ids), '?')) . ')' : '';
    $db->prepare("UPDATE avisos SET vigente = 0 WHERE fuente = ? AND vigente = 1$menos")->execute(array_merge([$fuente], $ids));
}

function correrFuente(PDO $db, $fuente, $config, DateTimeImmutable $ahora) {
    $stmt = $db->prepare('SELECT corte, base FROM avisos_fuentes WHERE fuente = ?');
    $stmt->execute([$fuente]);
    $previo = $stmt->fetch(PDO::FETCH_ASSOC) ?: ['corte' => null, 'base' => null];
    $stmt->closeCursor();

    $corte = empty($config['diaria']) ? null : corteDiario($ahora)->format('Y-m-d');
    $base = $previo['base'];
    $hecho = 'al día';

    if ($corte === null || $corte !== $previo['corte']) {
        $resultado = $config['calcular']($db, $ahora, $base === null ? null : json_decode($base, true));
        if (array_key_exists(1, $resultado)) $base = json_encode((object)$resultado[1]);
        $hecho = count($resultado[0]) . ' avisos';
        $db->beginTransaction();
        guardarAvisos($db, $fuente, $resultado[0], $config, $ahora);
    } else {
        $db->beginTransaction();
    }

    $ya = utc();
    $db->prepare("
        INSERT INTO avisos_fuentes (fuente, corte, base, intento_en, ok_en, error) VALUES (?, ?, ?, ?, ?, NULL)
        ON DUPLICATE KEY UPDATE corte = VALUES(corte), base = VALUES(base), intento_en = VALUES(intento_en), ok_en = VALUES(ok_en), error = NULL
    ")->execute([$fuente, $corte, $base, $ya, $ya]);
    $db->commit();
    return $hecho;
}

function anotarFallo(PDO $db, $fuente, $mensaje) {
    $db->prepare("
        INSERT INTO avisos_fuentes (fuente, intento_en, error) VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE intento_en = VALUES(intento_en), error = VALUES(error)
    ")->execute([$fuente, utc(), mb_substr($mensaje, 0, 255)]);
}

$detalle = in_array('--detalle', $argv ?? [], true);
$db = (new Conexion())->getConnection();
if (!$db) exit(1);
$db->exec('SET NAMES utf8mb4');

// Si la vuelta anterior sigue corriendo, esta no hace nada.
if ((string)$db->query("SELECT GET_LOCK('ima_avisos_generar', 0)")->fetchColumn() !== '1') exit(0);

$ahora = new DateTimeImmutable('now', new DateTimeZone('UTC'));
$fallos = 0;
foreach ($FUENTES as $fuente => $config) {
    try {
        $hecho = correrFuente($db, $fuente, $config, $ahora);
        if ($detalle) echo "$fuente: $hecho\n";
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        $fallos++;
        echo "$fuente: FALLÓ · {$e->getMessage()}\n";
        try {
            anotarFallo($db, $fuente, $e->getMessage());
        } catch (Throwable $otro) {
            echo "$fuente: no se pudo anotar el fallo · {$otro->getMessage()}\n";
        }
    }
}

$db->prepare('DELETE FROM avisos WHERE vigente = 0 AND actualizado_en < ?')->execute([utc('-' . DIAS_PARA_BORRAR . ' days')]);
exit($fallos ? 1 : 0);
