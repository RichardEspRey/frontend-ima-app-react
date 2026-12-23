<?php

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}
include_once 'conexion.php';

// ── Avisos calculados en el front · quién recibe cada uno ────────────────────
//
// getMisCategorias · los avisos a los que está suscrita una persona
// getSuscriptores  · quiénes reciben un aviso
// getDisponibles   · quiénes todavía no lo reciben
// suscribir        · da de alta a alguien en un aviso
// desuscribir      · lo da de baja
// getComentariosViaje · comentarios de etapas que se subieron o cambiaron (2026-12-17)
// getViajesSinDiesel  · viajes de EE. UU. que pasaron a Almost Over sin cargas de diesel (2026-12-18)
// getEstadoAvisos     · lo que una persona ya leyó y lo que quitó de la campana (2026-12-22)
// read_guardar_avisos · guarda lo que leyó, quitó o regresó (2026-12-22)
// getMisAvisos        · los avisos que le tocan a una persona, ya calculados (2026-12-23)
//
// Solo leen y escriben `notif_suscriptores` (SQL 010). No usan procedimientos ni
// tocan las tablas de los BL. Los avisos los deja en `avisos` la tarea programada
// `avisos_generar.php` (SQL 040); si no corre, la app los arma como antes.

$CATEGORIAS_DE_AVISO = [
    'diesel_state',
    'diesel_fleetone',
    'sin_fallas',
    'sin_inspeccion',
    'viaje_programado',
    'viaje_despacho',
    'viaje_documentos',
    'safety_libro',
    'safety_diesel',
    'safety_pcmiller',
    'doc_por_vencer',
    'doc_vencido',
    'doc_semanal',
    'viaje_comentario',
    'viaje_sin_diesel',
    'gasto_eliminacion',
    'gasto_eliminacion_resuelta',
];

// ── Comentarios de los viajes (2026-12-17) ──────────────────────────────────
// Salen de la bitácora: los triggers de `trip_stages` guardan cada alta y cada cambio con
// el registro antes y después. Un aviso es una etapa que se dio de alta con comentario, o
// a la que se le cambió el comentario por uno que no está vacío. Así cuenta lo que se
// guarde desde la web, el móvil o cualquier otro lado, y se sabe quién y cuándo. En un
// cambio la bitácora solo guarda las columnas que cambiaron, así que el viaje y el número de
// etapa se toman de `trip_stages`.

define('DIAS_DE_COMENTARIOS', 14);
define('MAXIMO_DE_COMENTARIOS', 100);

function textoDeComentario($registro) {
    if (!is_array($registro) || !array_key_exists('comments', $registro) || $registro['comments'] === null) return '';
    return trim((string)$registro['comments']);
}

// ── Viajes sin diesel (2026-12-18) ───────────────────────────────────────────
// Un viaje de EE. UU. que pasó de In Transit a Almost Over (la bitácora de `trips` guarda el
// cambio de status con su fecha) y que no tiene ninguna fila en `diesel`. Deja de salir en
// cuanto se le captura una carga, si regresa a In Transit o a los 14 días del cambio.

define('DIAS_SIN_DIESEL', 14);

function nomenclaturaDeViaje($viaje) {
    $partes = [$viaje['trip_number'], $viaje['country_code']];
    if ((string)$viaje['is_transnational'] === '1' && $viaje['transnational_number'] !== null && $viaje['movement_number'] !== null) {
        $partes[] = $viaje['transnational_number'] . 'T' . $viaje['movement_number'];
    }
    $partes[] = $viaje['trip_year'];
    return implode('-', array_filter($partes, function ($p) { return $p !== null && $p !== ''; }));
}

// Las personas que pueden recibir avisos: las cuentas de la oficina. Los operadores
// entran por el móvil y no ven la campana.
define('PERSONAS_DE_OFICINA', "Users_credentials uc WHERE uc.type <> 'Driver' AND COALESCE(uc.active, 1) = 1");

function personaDeAviso($fila) {
    return [
        'id' => (string)$fila['id'],
        'name' => $fila['name'] ?? '',
        'user' => $fila['user'] ?? '',
        'subscribed_at' => $fila['subscribed_at'] ?? null,
    ];
}

function categoriaDeAviso($categorias) {
    $categoria = $_POST['categoria'] ?? '';
    if (!in_array($categoria, $categorias, true)) {
        throw new Exception("Categoría no reconocida.");
    }
    return $categoria;
}

function usuarioDeAviso() {
    $user_id = $_POST['user_id'] ?? '';
    if (!filter_var($user_id, FILTER_VALIDATE_INT)) {
        throw new Exception("user_id es requerido.");
    }
    return (int)$user_id;
}

// ── Lo leído y lo quitado de la campana (2026-12-22) ─────────────────────────
// Una fila por persona y aviso en `avisos_estado` (SQL 038), para que la campana cuente lo
// mismo en todos los navegadores. Leído nunca se deshace; quitado sí («Deshacer»), y solo
// cambia si `oculto` viene en el cambio. Se conservan los más recientes de cada persona.
//
// `read_guardar_avisos` empieza con «read» a propósito: así la bitácora la toma como consulta
// y no guarda un renglón por cada aviso que alguien abre.

define('AVISOS_POR_PERSONA', 2000);
define('HOLGURA_DE_LIMPIEZA', 200);
define('CAMBIOS_POR_ENVIO', 300);
define('LARGO_AVISO_ID', 190);

function personaDeEstado() {
    $user_id = usuarioDeAviso();
    $quien = $_POST['_usuario'] ?? '';
    if ($quien !== '' && (string)$quien !== (string)$user_id) {
        throw new Exception("solo puedes ver y cambiar tus propios avisos.");
    }
    return $user_id;
}

function cambiosDeEstado() {
    $lista = json_decode((string)($_POST['cambios'] ?? ''), true);
    if (!is_array($lista)) throw new Exception("los cambios no son válidos.");
    if (count($lista) > CAMBIOS_POR_ENVIO) throw new Exception("son demasiados cambios en un envío.");

    $cambios = [];
    foreach ($lista as $cambio) {
        $id = is_array($cambio) && is_scalar($cambio['id'] ?? null) ? trim((string)$cambio['id']) : '';
        if ($id === '' || strlen($id) > LARGO_AVISO_ID) continue;
        $cambios[] = [
            'id'     => $id,
            'leido'  => empty($cambio['leido']) ? 0 : 1,
            'oculto' => array_key_exists('oculto', $cambio) ? (empty($cambio['oculto']) ? 0 : 1) : null,
        ];
    }
    return $cambios;
}

// ── Avisos calculados en el servidor (2026-12-23) ────────────────────────────
// `al_dia` son las fuentes generadas hace poco: solo de esas usa la app lo que llega de
// aquí, y las demás las calcula ella. Con `firma` igual a la anterior no se repite la lista.

define('MINUTOS_AL_DIA', 20);
define('MAXIMO_DE_MIS_AVISOS', 300);

$option = $_REQUEST['op'];

switch ($option) {

    // Polling cada 15s (toast). Trae solo lo no entregado y lo marca como recibido
    // en la misma llamada, así nunca se repite en el siguiente poll.
    case 'getNew':
        header("Content-Type: application/json");

        $user_id = $_POST['user_id'] ?? '';

        try {
            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("CALL sp_notifications_trips_get_new(:user_id)");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $stmt->closeCursor();

            echo json_encode([
                "status" => "success",
                "notifications" => $rows
            ]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener notificaciones nuevas: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Pantalla "ver todas las notificaciones": historial completo ya recibido por el usuario.
    case 'getAll':
        header("Content-Type: application/json");

        $user_id = $_POST['user_id'] ?? '';
        $limit = isset($_POST['limit']) ? (int)$_POST['limit'] : 20;

        try {
            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("CALL sp_notifications_trips_get_all(:user_id, :limit)");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->execute();
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $stmt->closeCursor();

            echo json_encode([
                "status" => "success",
                "notifications" => $rows
            ]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener las notificaciones: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Registra un evento de notificación de viaje (llamarlo cuando ocurra la acción,
    // ej. subida de un documento). El mensaje se arma aquí según tipo_accion, para
    // dejar abierto a agregar más acciones sin cambiar el contrato del endpoint.
    case 'create':
        header("Content-Type: application/json");

        $user_id = $_POST['user_id'] ?? '';
        $trip_id = $_POST['trip_id'] ?? '';
        $tipo_accion = $_POST['tipo_accion'] ?? '';

        try {
            if (!$user_id || !$trip_id || !$tipo_accion) {
                throw new Exception("user_id, trip_id y tipo_accion son requeridos.");
            }

            switch ($tipo_accion) {
                case 'documento_subido':
                    $tipo_documento = $_POST['tipo_documento'] ?? 'documento';
                    $mensaje = "Se subió el documento '{$tipo_documento}' en el viaje #{$trip_id}.";
                    break;
                default:
                    throw new Exception("tipo_accion '{$tipo_accion}' no reconocido.");
            }

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("CALL sp_notifications_trips_create(:user_id, :trip_id, :mensaje)");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->bindParam(':trip_id', $trip_id, PDO::PARAM_INT);
            $stmt->bindParam(':mensaje', $mensaje, PDO::PARAM_STR);
            $stmt->execute();
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            $stmt->closeCursor();

            echo json_encode([
                "status" => "success",
                "notification_id" => $row['notification_id'] ?? null
            ]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al registrar la notificación: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Alta/reactivación de un usuario como suscriptor de notificaciones de viajes.
    case 'subscribe':
        header("Content-Type: application/json");

        $user_id = $_POST['user_id'] ?? '';

        try {
            if (!$user_id) throw new Exception("user_id es requerido.");

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("CALL sp_notifications_trips_subscribe(:user_id)");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();
            $stmt->closeCursor();

            echo json_encode(["status" => "success"]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al suscribir al usuario: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Baja de un suscriptor (no se borra el registro, solo se desactiva).
    case 'unsubscribe':
        header("Content-Type: application/json");

        $user_id = $_POST['user_id'] ?? '';

        try {
            if (!$user_id) throw new Exception("user_id es requerido.");

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("CALL sp_notifications_trips_unsubscribe(:user_id)");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();
            $stmt->closeCursor();

            echo json_encode(["status" => "success"]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al dar de baja al usuario: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Notifications Manager: usuarios actualmente suscritos a notificaciones de viajes.
    case 'getSubscribers':
        header("Content-Type: application/json");

        try {
            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("CALL sp_notifications_trips_get_subscribers()");
            $stmt->execute();
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $stmt->closeCursor();

            echo json_encode([
                "status" => "success",
                "users" => $rows
            ]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener suscriptores: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Notifications Manager: candidatos para el diálogo "Agregar usuario"
    // (usuarios activos, sin driver_id, que aún no están suscritos).
    case 'getAvailableUsers':
        header("Content-Type: application/json");

        try {
            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("CALL sp_notifications_trips_get_available_users()");
            $stmt->execute();
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $stmt->closeCursor();

            echo json_encode([
                "status" => "success",
                "users" => $rows
            ]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener usuarios disponibles: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // ── Avisos calculados en el front ────────────────────────────────────────

    // Campana: a qué avisos está suscrita la persona.
    case 'getMisCategorias':
        header("Content-Type: application/json");

        try {
            $user_id = usuarioDeAviso();

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("SELECT categoria FROM notif_suscriptores WHERE user_id = ?");
            $stmt->execute([$user_id]);

            echo json_encode([
                "status" => "success",
                "categorias" => array_values(array_intersect($stmt->fetchAll(PDO::FETCH_COLUMN), $CATEGORIAS_DE_AVISO))
            ]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener los avisos del usuario: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Campana: los avisos vigentes de las categorías a las que está suscrita la persona.
    case 'getMisAvisos':
        header("Content-Type: application/json; charset=utf-8");

        try {
            $user_id = personaDeEstado();

            $database = new Conexion();
            $db = $database->getConnection();
            $db->exec("SET NAMES utf8mb4");

            $stmt = $db->prepare("SELECT categoria FROM notif_suscriptores WHERE user_id = ? ORDER BY categoria");
            $stmt->execute([$user_id]);
            $categorias = array_values(array_intersect($stmt->fetchAll(PDO::FETCH_COLUMN), $CATEGORIAS_DE_AVISO));

            $stmt = $db->prepare("SELECT fuente FROM avisos_fuentes WHERE ok_en >= ? ORDER BY fuente");
            $stmt->execute([gmdate('Y-m-d H:i:s', time() - MINUTOS_AL_DIA * 60)]);
            $al_dia = $stmt->fetchAll(PDO::FETCH_COLUMN);

            $avisos = [];
            if ($categorias && $al_dia) {
                $marcas = implode(',', array_fill(0, count($categorias), '?'));
                $stmt = $db->prepare("
                    SELECT clave, fuente, categoria, tipo, titulo, subtitulo, detalle, destino, fecha
                      FROM avisos
                     WHERE vigente = 1 AND categoria IN ($marcas)
                       AND (solo_usuario IS NULL OR solo_usuario = ?)
                       AND (excepto_usuario IS NULL OR excepto_usuario <> ?)
                  ORDER BY fecha DESC, clave
                     LIMIT " . MAXIMO_DE_MIS_AVISOS);
                $stmt->execute(array_merge($categorias, [$user_id, $user_id]));
                foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $a) {
                    if (!in_array($a['fuente'], $al_dia, true)) continue;
                    $avisos[] = [
                        'id'         => $a['clave'],
                        'fuente'     => $a['fuente'],
                        'categoria'  => $a['categoria'],
                        'tipo'       => $a['tipo'],
                        'titulo'     => $a['titulo'],
                        'subtitulo'  => $a['subtitulo'],
                        'detalle'    => $a['detalle'],
                        'created_at' => $a['fecha'],
                        'destino'    => json_decode((string)$a['destino'], true),
                    ];
                }
            }

            $datos = ['categorias' => $categorias, 'al_dia' => $al_dia, 'avisos' => $avisos];
            $firma = md5(json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE));
            $respuesta = ($_POST['firma'] ?? '') === $firma
                ? ["status" => "success", "firma" => $firma, "sin_cambios" => true]
                : ["status" => "success", "firma" => $firma] + $datos;
            echo json_encode($respuesta, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener los avisos: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Campana: comentarios de etapas subidos o cambiados en los últimos 14 días.
    case 'getComentariosViaje':
        header("Content-Type: application/json; charset=utf-8");

        try {
            $database = new Conexion();
            $db = $database->getConnection();
            $db->exec("SET NAMES utf8mb4");

            $desde = gmdate('Y-m-d H:i:s', time() - DIAS_DE_COMENTARIOS * 86400);
            $stmt = $db->prepare("
                SELECT c.id, c.fecha_utc, c.usuario_id, c.registro_id, c.operacion, c.antes, c.despues,
                       uc.name AS autor, b.app, ts.trip_id AS etapa_trip_id, ts.stage_number AS etapa_numero
                  FROM bitacora_cambios c
             LEFT JOIN trip_stages ts ON ts.trip_stage_id = c.registro_id
             LEFT JOIN bitacora b ON b.peticion = c.peticion
             LEFT JOIN Users_credentials uc ON uc.id = c.usuario_id
                 WHERE c.fecha_utc >= ? AND c.tabla = 'trip_stages' AND c.operacion IN ('I', 'U')
              ORDER BY c.fecha_utc DESC, c.id DESC
            ");
            $stmt->execute([$desde]);

            $comentarios = [];
            foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $fila) {
                $antes = json_decode((string)$fila['antes'], true);
                $despues = json_decode((string)$fila['despues'], true);
                $nuevo = textoDeComentario($despues);
                $anterior = $fila['operacion'] === 'U' ? textoDeComentario($antes) : '';
                if ($nuevo === '' || $nuevo === $anterior) continue;
                $comentarios[] = [
                    'id'           => (string)$fila['id'],
                    'fecha_utc'    => $fila['fecha_utc'],
                    'trip_id'      => (string)($fila['etapa_trip_id'] ?? ($despues['trip_id'] ?? '')),
                    'stage_id'     => (string)$fila['registro_id'],
                    'stage_number' => (string)($fila['etapa_numero'] ?? ($despues['stage_number'] ?? '')),
                    'comentario'   => mb_substr($nuevo, 0, 500),
                    'anterior'     => mb_substr($anterior, 0, 500),
                    'nuevo'        => $fila['operacion'] === 'I' || $anterior === '',
                    'usuario_id'   => $fila['usuario_id'] === null ? null : (string)$fila['usuario_id'],
                    'autor'        => $fila['autor'],
                    'app'          => $fila['app'],
                ];
                if (count($comentarios) >= MAXIMO_DE_COMENTARIOS) break;
            }

            $ids = array_values(array_unique(array_filter(array_column($comentarios, 'trip_id'))));
            $viajes = [];
            if ($ids) {
                $marcas = implode(',', array_fill(0, count($ids), '?'));
                $stmtViajes = $db->prepare("
                    SELECT trip_id, trip_number, country_code, trip_year, is_transnational,
                           transnational_number, movement_number, status
                      FROM trips WHERE trip_id IN ($marcas)
                ");
                $stmtViajes->execute($ids);
                foreach ($stmtViajes->fetchAll(PDO::FETCH_ASSOC) as $v) $viajes[(string)$v['trip_id']] = $v;
            }

            foreach ($comentarios as &$c) {
                $viaje = $viajes[$c['trip_id']] ?? null;
                $c['nomenclatura'] = $viaje ? nomenclaturaDeViaje($viaje) : '';
                $c['estatus_viaje'] = $viaje['status'] ?? null;
            }
            unset($c);

            echo json_encode(["status" => "success", "comentarios" => $comentarios], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener los comentarios de viajes: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Campana: viajes de EE. UU. que pasaron a Almost Over sin ninguna carga de diesel.
    case 'getViajesSinDiesel':
        header("Content-Type: application/json; charset=utf-8");

        try {
            $database = new Conexion();
            $db = $database->getConnection();
            $db->exec("SET NAMES utf8mb4");

            $desde = gmdate('Y-m-d H:i:s', time() - DIAS_SIN_DIESEL * 86400);
            $stmt = $db->prepare("
                SELECT c.registro_id, c.fecha_utc, c.antes, c.despues, uc.name AS autor
                  FROM bitacora_cambios c
             LEFT JOIN Users_credentials uc ON uc.id = c.usuario_id
                 WHERE c.fecha_utc >= ? AND c.tabla = 'trips' AND c.operacion = 'U'
              ORDER BY c.fecha_utc DESC, c.id DESC
            ");
            $stmt->execute([$desde]);

            $pasos = [];
            foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $fila) {
                $antes = json_decode((string)$fila['antes'], true);
                $despues = json_decode((string)$fila['despues'], true);
                if (($antes['status'] ?? null) !== 'In Transit' || ($despues['status'] ?? null) !== 'Almost Over') continue;
                $trip = (string)$fila['registro_id'];
                if (!isset($pasos[$trip])) $pasos[$trip] = ['fecha_utc' => $fila['fecha_utc'], 'autor' => $fila['autor']];
            }

            $viajes = [];
            if ($pasos) {
                $ids = array_keys($pasos);
                $marcas = implode(',', array_fill(0, count($ids), '?'));
                $stmtViajes = $db->prepare("
                    SELECT t.trip_id, t.trip_number, t.country_code, t.trip_year, t.is_transnational,
                           t.transnational_number, t.movement_number, t.status,
                           d.nombre AS operador, tr.unidad AS camion
                      FROM trips t
                 LEFT JOIN drivers d ON d.driver_id = t.driver_id
                 LEFT JOIN trucks tr ON tr.truck_id = t.truck_id
                     WHERE t.trip_id IN ($marcas)
                       AND t.country_code = 'US'
                       AND t.status IN ('Almost Over', 'Completed', 'Completado')
                       AND NOT EXISTS (SELECT 1 FROM diesel ds WHERE ds.trip_id = t.trip_id)
                ");
                $stmtViajes->execute($ids);
                foreach ($stmtViajes->fetchAll(PDO::FETCH_ASSOC) as $v) {
                    $paso = $pasos[(string)$v['trip_id']];
                    $viajes[] = [
                        'trip_id'      => (string)$v['trip_id'],
                        'nomenclatura' => nomenclaturaDeViaje($v),
                        'status'       => $v['status'],
                        'operador'     => $v['operador'],
                        'camion'       => $v['camion'] === null ? null : (string)$v['camion'],
                        'fecha_utc'    => $paso['fecha_utc'],
                        'autor'        => $paso['autor'],
                    ];
                }
                usort($viajes, function ($a, $b) { return strcmp($b['fecha_utc'], $a['fecha_utc']); });
            }

            echo json_encode(["status" => "success", "viajes" => $viajes], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener los viajes sin diesel: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Notifications Manager: quiénes reciben un aviso.
    case 'getSuscriptores':
        header("Content-Type: application/json");

        try {
            $categoria = categoriaDeAviso($CATEGORIAS_DE_AVISO);

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("
                SELECT uc.id, uc.name, uc.user, s.creado_en AS subscribed_at
                  FROM notif_suscriptores s
                  JOIN Users_credentials uc ON uc.id = s.user_id
                 WHERE s.categoria = ?
              ORDER BY uc.name
            ");
            $stmt->execute([$categoria]);

            echo json_encode([
                "status" => "success",
                "users" => array_map('personaDeAviso', $stmt->fetchAll(PDO::FETCH_ASSOC))
            ]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener suscriptores del aviso: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Notifications Manager: quiénes todavía no reciben un aviso.
    case 'getDisponibles':
        header("Content-Type: application/json");

        try {
            $categoria = categoriaDeAviso($CATEGORIAS_DE_AVISO);

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("
                SELECT uc.id, uc.name, uc.user
                  FROM " . PERSONAS_DE_OFICINA . "
                   AND uc.id NOT IN (SELECT user_id FROM notif_suscriptores WHERE categoria = ?)
              ORDER BY uc.name
            ");
            $stmt->execute([$categoria]);

            echo json_encode([
                "status" => "success",
                "users" => array_map('personaDeAviso', $stmt->fetchAll(PDO::FETCH_ASSOC))
            ]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener usuarios disponibles del aviso: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Alta de una persona en un aviso.
    case 'suscribir':
        header("Content-Type: application/json");

        try {
            $categoria = categoriaDeAviso($CATEGORIAS_DE_AVISO);
            $user_id = usuarioDeAviso();
            $id_usuario = $_POST['id_usuario'] ?? null;

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("
                INSERT IGNORE INTO notif_suscriptores (categoria, user_id, creado_por)
                SELECT ?, uc.id, ? FROM " . PERSONAS_DE_OFICINA . " AND uc.id = ?
            ");
            $stmt->execute([
                $categoria,
                filter_var($id_usuario, FILTER_VALIDATE_INT) ? (int)$id_usuario : null,
                $user_id,
            ]);

            echo json_encode(["status" => "success", "agregado" => $stmt->rowCount() > 0]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al suscribir al aviso: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Baja de una persona de un aviso.
    case 'desuscribir':
        header("Content-Type: application/json");

        try {
            $categoria = categoriaDeAviso($CATEGORIAS_DE_AVISO);
            $user_id = usuarioDeAviso();

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("DELETE FROM notif_suscriptores WHERE categoria = ? AND user_id = ?");
            $stmt->execute([$categoria, $user_id]);

            echo json_encode(["status" => "success", "quitado" => $stmt->rowCount() > 0]);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al dar de baja del aviso: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Campana: lo leído y lo quitado, del más viejo al más nuevo.
    case 'getEstadoAvisos':
        header("Content-Type: application/json; charset=utf-8");

        try {
            $user_id = personaDeEstado();

            $database = new Conexion();
            $db = $database->getConnection();
            $db->exec("SET NAMES utf8mb4");

            $stmt = $db->prepare("
                SELECT aviso_id, leido, oculto FROM avisos_estado
                 WHERE usuario_id = ?
              ORDER BY actualizado_en DESC
                 LIMIT " . AVISOS_POR_PERSONA);
            $stmt->execute([$user_id]);

            $leidos = [];
            $ocultos = [];
            foreach (array_reverse($stmt->fetchAll(PDO::FETCH_ASSOC)) as $fila) {
                if ((int)$fila['leido'] === 1) $leidos[] = (string)$fila['aviso_id'];
                if ((int)$fila['oculto'] === 1) $ocultos[] = (string)$fila['aviso_id'];
            }

            echo json_encode(["status" => "success", "leidos" => $leidos, "ocultos" => $ocultos], JSON_UNESCAPED_UNICODE);
        } catch (Exception $e) {
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener lo leído en la campana: " . $e->getMessage()
            ]);
        }

        exit();
    break;

    // Campana: guarda lo que la persona leyó, quitó o regresó.
    case 'read_guardar_avisos':
        header("Content-Type: application/json; charset=utf-8");

        $db = null;
        try {
            $user_id = personaDeEstado();
            $cambios = cambiosDeEstado();

            $database = new Conexion();
            $db = $database->getConnection();
            $db->exec("SET NAMES utf8mb4");

            $stmt = $db->prepare("SELECT 1 FROM " . PERSONAS_DE_OFICINA . " AND uc.id = ?");
            $stmt->execute([$user_id]);
            if (!$stmt->fetchColumn()) throw new Exception("la cuenta no está activa.");
            $stmt->closeCursor();

            $db->beginTransaction();
            $guardar = $db->prepare("
                INSERT INTO avisos_estado (usuario_id, aviso_id, leido, oculto, actualizado_en)
                VALUES (?, ?, ?, ?, UTC_TIMESTAMP())
                ON DUPLICATE KEY UPDATE
                    leido = GREATEST(leido, VALUES(leido)),
                    oculto = IF(? = 1, VALUES(oculto), oculto),
                    actualizado_en = VALUES(actualizado_en)
            ");
            foreach ($cambios as $c) {
                $guardar->execute([$user_id, $c['id'], $c['leido'], $c['oculto'] ?? 0, $c['oculto'] === null ? 0 : 1]);
            }

            $stmt = $db->prepare("SELECT COUNT(*) FROM avisos_estado WHERE usuario_id = ?");
            $stmt->execute([$user_id]);
            $total = (int)$stmt->fetchColumn();
            $stmt->closeCursor();
            if ($total > AVISOS_POR_PERSONA + HOLGURA_DE_LIMPIEZA) {
                $sobran = $total - AVISOS_POR_PERSONA;
                $limpiar = $db->prepare("DELETE FROM avisos_estado WHERE usuario_id = ? ORDER BY actualizado_en ASC LIMIT $sobran");
                $limpiar->execute([$user_id]);
            }
            $db->commit();

            echo json_encode(["status" => "success", "guardados" => count($cambios)]);
        } catch (Exception $e) {
            if ($db && $db->inTransaction()) $db->rollBack();
            echo json_encode([
                "status" => "error",
                "message" => "Error al guardar lo leído en la campana: " . $e->getMessage()
            ]);
        }

        exit();
    break;

  }

?>
