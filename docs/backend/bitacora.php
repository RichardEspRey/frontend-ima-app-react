<?php
// Bitácora de auditoría · consulta
//
// listar     · una página de la bitácora, con filtros; sin los datos de cada fila
// detalle    · una fila completa: datos recibidos y cambios registrados
// getFiltros · usuarios y archivos que aparecen, para los selectores de la pantalla
// historial  · todo lo que le ha pasado a un gasto, un viaje o un operador (2026-12-19)
//
// Solo lee. Las operaciones tienen nombre de lectura, así que la propia bitácora
// no las registra.
//
// Quién puede consultarla: solo quien tenga encendido el permiso `bitacora_ver` (SQL 015),
// aunque sea administrador. Decidido por Emiliano el 2026-11-17: ser Admin no basta, para
// que la vea únicamente a quien él se la dé. Se comprueba con el `_usuario` que manda la app. La API no tiene sesión
// real, así que esto evita que la pantalla se abra por error, no que alguien con
// mala intención la lea con curl.
//
// Las fechas viajan en UTC (`fecha_utc`); la pantalla las convierte a hora de Monterrey
// y manda los rangos ya convertidos (desde_utc / hasta_utc).

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once 'conexion.php';

header("Content-Type: application/json; charset=utf-8");

define('POR_PAGINA_MAXIMO', 100);

function responder($datos) {
    echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit();
}

function fallar($codigo, $mensaje) {
    http_response_code($codigo);
    responder(['status' => 'error', 'message' => $mensaje]);
}

function esFechaUtc($texto) {
    return is_string($texto) && preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', $texto) === 1;
}

// ── Historial de un registro (2026-12-19) ──────────────────────────────────────
// Junta los cambios del registro y los de sus tablas hijas (y nietas). Para cada hija se
// buscan los ids que tiene hoy y los que tuvo alguna vez según la propia bitácora (las altas y
// bajas guardan el registro completo), así salen también los renglones que ya se borraron.
// En un cambio la bitácora solo guarda las columnas que cambiaron, por eso se buscan por id y
// no por la columna del padre. Los triggers existen desde el 2026-11-17.
//
// Cada hija: [tabla, llave, columna del padre, padre] donde padre es 'raiz' o el nombre de
// otra hija. Las de llave compuesta («viaje-operador») se buscan por prefijo.

define('MAXIMO_HISTORIAL', 600);

const ENTIDADES_HISTORIAL = [
    'gasto' => [
        'raiz'  => ['gastos', 'id_gasto'],
        'hijas' => [
            ['detalles_gasto', 'id_detalle_gasto', 'id_gasto', 'raiz'],
            ['gastos_documentos', 'id_documento', 'id_gasto', 'raiz'],
            ['gastos_solicitudes_eliminacion', 'id', 'id_gasto', 'raiz'],
        ],
    ],
    'viaje' => [
        'raiz'  => ['trips', 'trip_id'],
        'hijas' => [
            ['trip_stages', 'trip_stage_id', 'trip_id', 'raiz'],
            ['stage_stops', 'stop_id', 'trip_stage_id', 'trip_stages'],
            ['trip_stage_invoices', 'id', 'stage_id', 'trip_stages'],
            ['trip_payments', 'payment_id', 'trip_id', 'raiz'],
            ['gastos_viaje', 'id', 'trip_id', 'raiz'],
            ['gastos_viaje_tickets', 'id', 'trip_id', 'raiz'],
            ['diesel', 'id', 'trip_id', 'raiz'],
            ['diesel_tickets', 'id', 'trip_id', 'raiz'],
            ['pago_trayecto_viaje', null, 'trip_id', 'raiz'],
        ],
    ],
    'operador' => [
        'raiz'  => ['drivers', 'driver_id'],
        'hijas' => [
            ['drivers_documents', 'doc_id', 'driver_id', 'raiz'],
            ['status_documents_Drivers', 'id', 'driver_id', 'raiz'],
        ],
    ],
];

function marcas($n) {
    return implode(',', array_fill(0, $n, '?'));
}

// Ids de una hija: los que tiene hoy y los que la bitácora vio alguna vez con ese padre.
function idsDeHija(PDO $db, $tabla, $llave, $columnaPadre, array $padres) {
    if (!$padres) return [];
    $ids = [];
    $stmt = $db->prepare("SELECT `$llave` FROM `$tabla` WHERE `$columnaPadre` IN (" . marcas(count($padres)) . ")");
    $stmt->execute($padres);
    foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $id) $ids[(string)$id] = true;

    $stmt = $db->prepare("
        SELECT DISTINCT registro_id FROM bitacora_cambios
         WHERE tabla = ? AND operacion IN ('I', 'D')
           AND JSON_UNQUOTE(JSON_EXTRACT(COALESCE(despues, antes), ?)) IN (" . marcas(count($padres)) . ")
    ");
    $stmt->execute(array_merge([$tabla, '$."' . $columnaPadre . '"'], $padres));
    foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $id) $ids[(string)$id] = true;
    return array_keys($ids);
}

function historialDe(PDO $db, $entidad, $id) {
    $def = ENTIDADES_HISTORIAL[$entidad];
    [$tablaRaiz] = $def['raiz'];
    $condiciones = ['(c.tabla = ? AND c.registro_id = ?)'];
    $valores = [$tablaRaiz, (string)$id];
    $idsPorTabla = ['raiz' => [(string)$id]];

    foreach ($def['hijas'] as [$tabla, $llave, $columnaPadre, $padre]) {
        $padres = $idsPorTabla[$padre] ?? [];
        if (!$padres) continue;
        if ($llave === null) {
            foreach ($padres as $p) {
                $condiciones[] = '(c.tabla = ? AND c.registro_id LIKE ?)';
                array_push($valores, $tabla, $p . '-%');
            }
            continue;
        }
        $ids = idsDeHija($db, $tabla, $llave, $columnaPadre, $padres);
        $idsPorTabla[$tabla] = $ids;
        if ($ids) {
            $condiciones[] = '(c.tabla = ? AND c.registro_id IN (' . marcas(count($ids)) . '))';
            $valores = array_merge($valores, [$tabla], $ids);
        }
    }

    $stmt = $db->prepare("
        SELECT c.id, c.fecha_utc, c.usuario_id, uc.name AS usuario_nombre, b.app, b.archivo, b.op,
               c.tabla, c.registro_id, c.operacion, c.antes, c.despues
          FROM bitacora_cambios c
     LEFT JOIN bitacora b ON b.peticion = c.peticion
     LEFT JOIN Users_credentials uc ON uc.id = c.usuario_id
         WHERE " . implode(' OR ', $condiciones) . "
      ORDER BY c.fecha_utc DESC, c.id DESC
         LIMIT " . MAXIMO_HISTORIAL);
    $stmt->execute($valores);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function puedeVer($db, $usuarioId) {
    $stmt = $db->prepare("
        SELECT 1
          FROM Users_credentials uc
         WHERE uc.id = ?
           AND COALESCE(uc.active, 1) = 1
           AND EXISTS (SELECT 1
                         FROM user_feature_flags uff
                         JOIN features f ON f.feature_id = uff.feature_id
                        WHERE uff.user_id = uc.id
                          AND uff.enabled = 1
                          AND f.feature_key = 'bitacora_ver')
    ");
    $stmt->execute([$usuarioId]);
    return (bool)$stmt->fetchColumn();
}

try {
    $conexion = new Conexion();
    $db = $conexion->getConnection();
    if (!$db) fallar(500, 'No se pudo conectar a la base de datos.');

    // La bitácora está en utf8mb4 y Users_credentials en latin1: así las dos llegan bien.
    $db->exec("SET NAMES utf8mb4");

    $usuarioId = $_POST['_usuario'] ?? '';
    if (!filter_var($usuarioId, FILTER_VALIDATE_INT) || !puedeVer($db, (int)$usuarioId)) {
        fallar(403, 'No tienes permiso para ver la bitácora.');
    }

    $op = $_POST['op'] ?? '';

    switch ($op) {
        case 'listar':
            $condiciones = [];
            $valores = [];

            if (esFechaUtc($_POST['desde_utc'] ?? null)) {
                $condiciones[] = 'b.fecha_utc >= ?';
                $valores[] = $_POST['desde_utc'];
            }
            if (esFechaUtc($_POST['hasta_utc'] ?? null)) {
                $condiciones[] = 'b.fecha_utc < ?';
                $valores[] = $_POST['hasta_utc'];
            }

            $usuario = $_POST['usuario_id'] ?? '';
            if ($usuario === 'sin') {
                $condiciones[] = 'b.usuario_id IS NULL';
            } elseif (filter_var($usuario, FILTER_VALIDATE_INT)) {
                $condiciones[] = 'b.usuario_id = ?';
                $valores[] = (int)$usuario;
            }

            $archivo = trim((string)($_POST['archivo'] ?? ''));
            if ($archivo !== '') {
                $condiciones[] = 'b.archivo = ?';
                $valores[] = $archivo;
            }

            $resultado = $_POST['resultado'] ?? '';
            if ($resultado === 'error') {
                $condiciones[] = "b.resultado = 'error'";
            } elseif ($resultado === 'exito') {
                $condiciones[] = "(b.resultado IS NULL OR b.resultado <> 'error')";
            }

            $texto = trim((string)($_POST['texto'] ?? ''));
            if ($texto !== '') {
                $condiciones[] = '(b.op LIKE ? OR b.datos LIKE ?)';
                $valores[] = '%' . $texto . '%';
                $valores[] = '%' . $texto . '%';
            }

            $donde = $condiciones ? 'WHERE ' . implode(' AND ', $condiciones) : '';

            $porPagina = (int)($_POST['por_pagina'] ?? 25);
            $porPagina = max(1, min(POR_PAGINA_MAXIMO, $porPagina));
            $pagina = max(0, (int)($_POST['pagina'] ?? 0));

            $total = $db->prepare("SELECT COUNT(*) FROM bitacora b {$donde}");
            $total->execute($valores);

            $stmt = $db->prepare("
                SELECT b.id, b.fecha_utc, b.usuario_id, uc.name AS usuario_nombre, uc.user AS usuario_cuenta,
                       b.app, b.app_version, b.archivo, b.op, b.resultado, b.mensaje, b.ip
                  FROM bitacora b
             LEFT JOIN Users_credentials uc ON uc.id = b.usuario_id
                {$donde}
              ORDER BY b.fecha_utc DESC, b.id DESC
                 LIMIT {$porPagina} OFFSET " . ($pagina * $porPagina)
            );
            $stmt->execute($valores);

            responder([
                'status' => 'success',
                'total' => (int)$total->fetchColumn(),
                'filas' => $stmt->fetchAll(PDO::FETCH_ASSOC),
            ]);

        case 'detalle':
            $id = $_POST['id'] ?? '';
            if (!filter_var($id, FILTER_VALIDATE_INT)) fallar(400, 'Falta id.');

            $stmt = $db->prepare("
                SELECT b.*, uc.name AS usuario_nombre, uc.user AS usuario_cuenta
                  FROM bitacora b
             LEFT JOIN Users_credentials uc ON uc.id = b.usuario_id
                 WHERE b.id = ?
            ");
            $stmt->execute([(int)$id]);
            $fila = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$fila) fallar(404, 'Ese registro no existe.');

            $cambios = $db->prepare("
                SELECT id, fecha_utc, tabla, registro_id, operacion, antes, despues
                  FROM bitacora_cambios
                 WHERE peticion = ?
              ORDER BY id
            ");
            $cambios->execute([$fila['peticion']]);

            responder([
                'status' => 'success',
                'fila' => $fila,
                'cambios' => $cambios->fetchAll(PDO::FETCH_ASSOC),
            ]);

        case 'getFiltros':
            $usuarios = $db->query("
                SELECT DISTINCT b.usuario_id AS id, uc.name, uc.user
                  FROM bitacora b
                  JOIN Users_credentials uc ON uc.id = b.usuario_id
              ORDER BY uc.name
            ")->fetchAll(PDO::FETCH_ASSOC);

            $archivos = $db->query("SELECT DISTINCT archivo FROM bitacora ORDER BY archivo")
                ->fetchAll(PDO::FETCH_COLUMN);

            responder([
                'status' => 'success',
                'usuarios' => $usuarios,
                'archivos' => $archivos,
            ]);

        case 'historial':
            $entidad = (string)($_POST['entidad'] ?? '');
            if (!isset(ENTIDADES_HISTORIAL[$entidad])) fallar(400, 'No se puede ver el historial de eso.');
            $id = $_POST['id'] ?? '';
            if (!filter_var($id, FILTER_VALIDATE_INT)) fallar(400, 'Falta el registro.');

            $cambios = historialDe($db, $entidad, (int)$id);
            responder([
                'status' => 'success',
                'entidad' => $entidad,
                'id' => (string)$id,
                'cambios' => $cambios,
                'recortado' => count($cambios) >= MAXIMO_HISTORIAL,
            ]);

        default:
            fallar(400, 'Operación no reconocida');
    }
} catch (Throwable $e) {
    fallar(500, $e->getMessage());
}
