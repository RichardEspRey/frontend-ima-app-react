<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

require_once 'conexion.php';

$op = isset($_POST['op']) ? $_POST['op'] : '';

// ── Bajas de usuarios (2026-12-15) ──────────────────────────────────────────
// Dar de baja no borra la cuenta: pone active = 0 y guarda cuándo, quién y por qué
// (columnas del SQL 029). Solo un Admin activo puede hacerlo, nadie se da de baja a sí
// mismo y siempre queda al menos un Admin activo. Quién hace la petición sale de
// `_usuario`, que la app de escritorio agrega a todas sus peticiones. La API no tiene
// sesión, así que esto ordena el uso de la app pero no es un candado de seguridad.

function idValido($valor) {
    return filter_var($valor, FILTER_VALIDATE_INT) !== false && (int)$valor > 0 ? (int)$valor : null;
}

function actorDeLaPeticion() {
    return idValido($_POST['_usuario'] ?? null);
}

function cuentaPorId(PDO $db, $id) {
    $stmt = $db->prepare("SELECT id, name, type, COALESCE(active, 1) AS active FROM Users_credentials WHERE id = ?");
    $stmt->execute([$id]);
    return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
}

function esAdmin($cuenta) {
    return $cuenta && strtolower(trim($cuenta['type'] ?? '')) === 'admin';
}

function adminsActivos(PDO $db) {
    return (int)$db->query("
        SELECT COUNT(*) FROM Users_credentials
         WHERE LOWER(TRIM(type)) = 'admin' AND COALESCE(active, 1) = 1
    ")->fetchColumn();
}

function motivoParaNoDarDeBaja(PDO $db, $actorId, $objetivoId) {
    if (!$actorId) return "No se sabe quién hace la baja. Cierra sesión y vuelve a entrar.";
    $actor = cuentaPorId($db, $actorId);
    if (!esAdmin($actor) || (int)$actor['active'] !== 1) return "Solo un Admin puede dar de baja usuarios.";
    if ($actorId === $objetivoId) return "No puedes darte de baja a ti mismo.";
    $objetivo = cuentaPorId($db, $objetivoId);
    if (!$objetivo) return "El usuario no existe.";
    if ((int)$objetivo['active'] !== 1) return "Ese usuario ya estaba dado de baja.";
    if (esAdmin($objetivo) && adminsActivos($db) <= 1) return "Es el último Admin activo; da de alta otro Admin antes.";
    return null;
}

// ── Datos de la cuenta (2026-12-17) ────────────────────────────────────────
// Correo de la empresa y fecha de entrada (columnas del SQL 032). Se capturan en el Gestor de
// accesos y se ven en Mi perfil. update_user y create_user solo los tocan si vienen en la
// petición, así que las versiones viejas de la app y la app móvil no los borran. Un valor
// vacío los deja en NULL.

function correoDeLaPeticion() {
    $correo = trim((string)($_POST['correo'] ?? ''));
    if ($correo === '') return null;
    if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) throw new Exception('El correo no es válido.');
    return $correo;
}

function fechaIngresoDeLaPeticion() {
    $fecha = trim((string)($_POST['fecha_ingreso'] ?? ''));
    if ($fecha === '') return null;
    $d = DateTime::createFromFormat('!Y-m-d', $fecha);
    if (!$d || $d->format('Y-m-d') !== $fecha) throw new Exception('La fecha de entrada no es válida.');
    return $fecha;
}

function motivoParaNoReactivar(PDO $db, $actorId, $objetivoId) {
    if (!$actorId) return "No se sabe quién hace el cambio. Cierra sesión y vuelve a entrar.";
    $actor = cuentaPorId($db, $actorId);
    if (!esAdmin($actor) || (int)$actor['active'] !== 1) return "Solo un Admin puede reactivar usuarios.";
    $objetivo = cuentaPorId($db, $objetivoId);
    if (!$objetivo) return "El usuario no existe.";
    if ((int)$objetivo['active'] === 1) return "Ese usuario ya está activo.";
    return null;
}

//API para obtener permisos del usuario
switch ($op) {

    //endpoint para actualizar datos de usuario en el accesscontrol
    case 'update_user':
        try {
            $user_id = isset($_POST['user_id']) && filter_var($_POST['user_id'], FILTER_VALIDATE_INT)
                       ? (int)$_POST['user_id']
                       : null;
            $name    = trim($_POST['name']   ?? '');
            $user    = trim($_POST['user']   ?? '');
            $type    = trim($_POST['type']   ?? '');
            $active  = isset($_POST['active']) ? (int)(bool)$_POST['active'] : null;
            $pass    = trim($_POST['pass']   ?? '');

            if (!$user_id) {
                echo json_encode(["status" => "error", "message" => "user_id inválido"]);
                break;
            }

            $database = new Conexion();
            $db = $database->getConnection();

            // Versiones de la app anteriores al 2026-12-15 dan de baja con el selector
            // «Estado» de este mismo formulario. Si cambia el estado, se aplican las mismas
            // reglas y se guarda la fecha y quién, igual que en dar_de_baja / reactivar_usuario.
            $cambioDeEstado = null;
            if ($active !== null) {
                $actual = cuentaPorId($db, $user_id);
                if ($actual && (int)$actual['active'] !== $active) {
                    $actorId = actorDeLaPeticion();
                    $error = $active === 0
                        ? motivoParaNoDarDeBaja($db, $actorId, $user_id)
                        : motivoParaNoReactivar($db, $actorId, $user_id);
                    if ($error) {
                        echo json_encode(["status" => "error", "message" => $error]);
                        break;
                    }
                    $cambioDeEstado = ['active' => $active, 'actor' => $actorId];
                }
            }

            $fields = [];
            $params = [':user_id' => $user_id];

            if ($name   !== '') { $fields[] = 'name = :name';     $params[':name']   = $name; }
            if ($user   !== '') { $fields[] = 'user = :user';     $params[':user']   = $user; }
            if ($type   !== '') { $fields[] = 'type = :type';     $params[':type']   = $type; }
            if ($active !== null) { $fields[] = 'active = :active'; $params[':active'] = $active; }
            if ($pass   !== '') { $fields[] = 'pass = :pass'; $params[':pass'] = $pass; }
            if (array_key_exists('correo', $_POST)) { $fields[] = 'correo = :correo'; $params[':correo'] = correoDeLaPeticion(); }
            if (array_key_exists('fecha_ingreso', $_POST)) { $fields[] = 'fecha_ingreso = :fecha_ingreso'; $params[':fecha_ingreso'] = fechaIngresoDeLaPeticion(); }

            if ($cambioDeEstado && $cambioDeEstado['active'] === 0) {
                $fields[] = 'baja_fecha = NOW()';
                $fields[] = 'baja_por = :baja_por';
                $fields[] = 'baja_motivo = NULL';
                $fields[] = 'push_token = NULL';
                $params[':baja_por'] = $cambioDeEstado['actor'];
            } elseif ($cambioDeEstado && $cambioDeEstado['active'] === 1) {
                $fields[] = 'baja_fecha = NULL';
                $fields[] = 'baja_por = NULL';
                $fields[] = 'baja_motivo = NULL';
            }

            if (empty($fields)) {
                echo json_encode(["status" => "error", "message" => "No hay campos para actualizar"]);
                break;
            }

            $sql  = "UPDATE Users_credentials SET " . implode(', ', $fields) . " WHERE id = :user_id";
            $stmt = $db->prepare($sql);
            $stmt->execute($params);

            echo json_encode(["status" => "success", "message" => "Usuario actualizado", "rows" => $stmt->rowCount()]);
        } catch (PDOException $e) {
            $msg = str_contains($e->getMessage(), 'Duplicate entry')
                   ? "El nombre de usuario ya existe"
                   : $e->getMessage();
            echo json_encode(["status" => "error", "message" => $msg]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    // Dar de baja a quien ya no trabaja en IMA (2026-12-15)
    case 'dar_de_baja':
        try {
            $user_id = idValido($_POST['user_id'] ?? null);
            $motivo  = trim($_POST['motivo'] ?? '');

            if (!$user_id) {
                echo json_encode(["status" => "error", "message" => "user_id inválido"]);
                break;
            }
            if (mb_strlen($motivo) < 3) {
                echo json_encode(["status" => "error", "message" => "Escribe el motivo de la baja."]);
                break;
            }

            $database = new Conexion();
            $db = $database->getConnection();

            $actorId = actorDeLaPeticion();
            $error = motivoParaNoDarDeBaja($db, $actorId, $user_id);
            if ($error) {
                echo json_encode(["status" => "error", "message" => $error]);
                break;
            }

            $stmt = $db->prepare("
                UPDATE Users_credentials
                   SET active = 0,
                       baja_fecha = NOW(),
                       baja_por = :actor,
                       baja_motivo = :motivo,
                       push_token = NULL
                 WHERE id = :user_id AND COALESCE(active, 1) = 1
            ");
            $stmt->execute([
                ':actor'   => $actorId,
                ':motivo'  => mb_substr($motivo, 0, 255),
                ':user_id' => $user_id,
            ]);

            echo json_encode(["status" => "success", "message" => "Usuario dado de baja", "rows" => $stmt->rowCount()]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    // Volver a dar de alta una cuenta dada de baja; conserva sus permisos (2026-12-15)
    case 'reactivar_usuario':
        try {
            $user_id = idValido($_POST['user_id'] ?? null);

            if (!$user_id) {
                echo json_encode(["status" => "error", "message" => "user_id inválido"]);
                break;
            }

            $database = new Conexion();
            $db = $database->getConnection();

            $error = motivoParaNoReactivar($db, actorDeLaPeticion(), $user_id);
            if ($error) {
                echo json_encode(["status" => "error", "message" => $error]);
                break;
            }

            $stmt = $db->prepare("
                UPDATE Users_credentials
                   SET active = 1, baja_fecha = NULL, baja_por = NULL, baja_motivo = NULL
                 WHERE id = :user_id
            ");
            $stmt->execute([':user_id' => $user_id]);

            echo json_encode(["status" => "success", "message" => "Usuario reactivado", "rows" => $stmt->rowCount()]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    // Mi perfil (2026-12-17): los datos de la cuenta de quien pide (_usuario).
    // get_users manda además `gestiona_accesos` (1 si tiene el Gestor de accesos de
    // operadores): la app muestra como Administrador a los Admin y a ellos.
    case 'mi_perfil':
        try {
            $id = actorDeLaPeticion();
            if (!$id) {
                echo json_encode(["status" => "error", "message" => "No se sabe quién pide. Vuelve a iniciar sesión."]);
                break;
            }
            $database = new Conexion();
            $db = $database->getConnection();
            $stmt = $db->prepare("
                SELECT id, name, user, pass, type, correo, fecha_ingreso
                  FROM Users_credentials
                 WHERE id = ? AND COALESCE(active, 1) = 1
            ");
            $stmt->execute([$id]);
            $perfil = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$perfil) {
                echo json_encode(["status" => "error", "message" => "No se encontró tu cuenta."]);
                break;
            }
            echo json_encode(["status" => "success", "perfil" => $perfil]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    //Obtener todos los usuarios
    case 'get_users':
        try {
            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->query("
                SELECT uc.id, uc.driver_id, uc.name, uc.user, uc.pass, uc.type, uc.active,
                       uc.correo, uc.fecha_ingreso,
                       EXISTS (
                           SELECT 1 FROM user_feature_flags uff
                             JOIN features f ON f.feature_id = uff.feature_id
                            WHERE uff.user_id = uc.id AND uff.enabled = 1
                              AND f.feature_key = 'gestor_accesos_drivers'
                       ) AS gestiona_accesos,
                       uc.baja_fecha, uc.baja_por, uc.baja_motivo, b.name AS baja_por_nombre
                FROM Users_credentials uc
                LEFT JOIN Users_credentials b ON b.id = uc.baja_por
                ORDER BY uc.name
            ");
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode(["status" => "success", "users" => $users]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    //obtener todas las funcionalidades del usuario para el accessManager
    case 'get_all_user_features':
        try {
            $user_id = isset($_POST['user_id']) && filter_var($_POST['user_id'], FILTER_VALIDATE_INT)
                ? (int)$_POST['user_id']
                : null;

            if (!$user_id ) {
                echo json_encode(["status" => "error", "message" => "user_id o app inválidos"]);
                break;
            }

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("
                SELECT
                    f.feature_id,
                    f.feature_key,
                    f.name,
                    f.description,
                    f.module,
                    f.plataform,
                    COALESCE(uff.enabled, 0) AS enabled
                FROM features f
                LEFT JOIN user_feature_flags uff
                    ON  uff.feature_id = f.feature_id
                    AND uff.user_id    = :user_id
                ORDER BY f.module, f.name
            ");

            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();

            $features = $stmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode(["status" => "success", "features" => $features]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    //funcion para crear usuarios nuevos
    case 'create_user':
        try {
            $name      = trim($_POST['name']  ?? '');
            $user      = trim($_POST['user']  ?? '');
            $pass      = trim($_POST['pass']  ?? '');
            $type      = trim($_POST['type']  ?? '');
            $driver_id = isset($_POST['driver_id']) && filter_var($_POST['driver_id'], FILTER_VALIDATE_INT)
                         ? (int)$_POST['driver_id']
                         : null;

            if (!$name || !$user || !$pass || !$type) {
                echo json_encode(["status" => "error", "message" => "Faltan campos: name, user, pass, type"]);
                break;
            }
            $correo        = correoDeLaPeticion();
            $fechaIngreso  = fechaIngresoDeLaPeticion();

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("
                INSERT INTO Users_credentials (driver_id, name, user, pass, type, correo, fecha_ingreso)
                VALUES (:driver_id, :name, :user, :pass, :type, :correo, :fecha_ingreso)
            ");
            $stmt->bindParam(':driver_id', $driver_id, PDO::PARAM_INT);
            $stmt->bindParam(':name',      $name,      PDO::PARAM_STR);
            $stmt->bindParam(':user',      $user,      PDO::PARAM_STR);
            $stmt->bindParam(':pass',      $pass,      PDO::PARAM_STR);
            $stmt->bindParam(':type',      $type,      PDO::PARAM_STR);
            $stmt->bindValue(':correo',        $correo);
            $stmt->bindValue(':fecha_ingreso', $fechaIngreso);
            $stmt->execute();

            echo json_encode([
                "status"  => "success",
                "message" => "Usuario creado",
                "id"      => (int)$db->lastInsertId()
            ]);
        } catch (PDOException $e) {
            $msg = str_contains($e->getMessage(), 'Duplicate entry')
                   ? "El nombre de usuario ya existe"
                   : $e->getMessage();
            echo json_encode(["status" => "error", "message" => $msg]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    // Manejador de funcionalidades para activar o desactivar en el menu de access manager
    // 1/06/2026
    /*case 'toggle_user_feature':
        try {
            $user_id    = isset($_POST['user_id'])    && filter_var($_POST['user_id'],    FILTER_VALIDATE_INT) ? (int)$_POST['user_id']    : null;
            $feature_id = isset($_POST['feature_id']) && filter_var($_POST['feature_id'], FILTER_VALIDATE_INT) ? (int)$_POST['feature_id'] : null;
            $enabled    = isset($_POST['enabled'])    ? (int)(bool)$_POST['enabled']                          : null;

            if (!$user_id || !$feature_id|| $enabled === null) {
                echo json_encode(["status" => "error", "message" => "Faltan parámetros: user_id, feature_id, app, enabled"]);
                break;
            }

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("
                INSERT INTO user_feature_flags (user_id, feature_id, enabled)
                VALUES (:user_id, :feature_id, :enabled)
                ON DUPLICATE KEY UPDATE enabled = :enabled_upd
            ");
            $stmt->bindParam(':user_id',     $user_id,    PDO::PARAM_INT);
            $stmt->bindParam(':feature_id',  $feature_id, PDO::PARAM_INT);
            $stmt->bindParam(':enabled',     $enabled,    PDO::PARAM_INT);
            $stmt->bindParam(':enabled_upd', $enabled,    PDO::PARAM_INT);
            $stmt->execute();

            echo json_encode(["status" => "success", "message" => "Feature actualizado"]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;*/

    case 'toggle_user_feature':
        try {
            $user_id    = isset($_POST['user_id']) ? (int)$_POST['user_id'] : null;
            $feature_id = isset($_POST['feature_id']) ? (int)$_POST['feature_id'] : null;
            $enabled    = isset($_POST['enabled']) ? (int)$_POST['enabled'] : null;

            if (!$user_id || !$feature_id || $enabled === null) {
                echo json_encode(["status" => "error", "message" => "Faltan parámetros: user_id, feature_id, enabled"]);
                break;
            }

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("
                INSERT INTO user_feature_flags (user_id, feature_id, enabled)
                VALUES (:user_id, :feature_id, :enabled)
                ON DUPLICATE KEY UPDATE enabled = :enabled_upd
            ");
            $stmt->bindParam(':user_id',     $user_id,    PDO::PARAM_INT);
            $stmt->bindParam(':feature_id',  $feature_id, PDO::PARAM_INT);
            $stmt->bindParam(':enabled',     $enabled,    PDO::PARAM_INT);
            $stmt->bindParam(':enabled_upd', $enabled,    PDO::PARAM_INT);
            $stmt->execute();

            echo json_encode(["status" => "success", "message" => "Feature actualizado"]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    //Obtener las funcionalidades activas del usuario dependiendo de la app a usar
    case 'get_user_features':
        try {
            $user_id = isset($_POST['user_id']) && filter_var($_POST['user_id'], FILTER_VALIDATE_INT)
                ? (int)$_POST['user_id']
                : null;

            $app = isset($_POST['app']) && in_array($_POST['app'], ['Desktop', 'Mobile'])
                ? $_POST['app']
                : 'mobile';

            if (!$user_id) {
                echo json_encode(["status" => "error", "message" => "user_id inválido"]);
                break;
            }

            $database = new Conexion();
            $db = $database->getConnection();

            $stmt = $db->prepare("
                SELECT f.feature_key, COALESCE(uff.enabled, 0) AS enabled
                FROM features f
                LEFT JOIN user_feature_flags uff
                    ON  uff.feature_id = f.feature_id
                    AND uff.user_id    = :user_id
                WHERE f.plataform = :app
                AND f.active    = 1
            ");

            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->bindParam(':app',     $app,     PDO::PARAM_STR);
            $stmt->execute();

            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC); // array plano de feature_key

            // `active` (2026-12-15): la app de escritorio cierra la sesión de una cuenta dada
            // de baja. Es un campo extra; la app móvil lo ignora.
            $cuenta = cuentaPorId($db, $user_id);
            $activa = $cuenta ? (int)$cuenta['active'] : 0;

            echo json_encode(["status" => "success", "active" => $activa, "features" => $rows]);

        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
    break;

    default:
        echo json_encode(["status" => "error", "message" => "Operación no reconocida"]);
    break;
}
?>
