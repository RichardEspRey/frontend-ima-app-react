<?php
// Campana: qué avisos leyó o quitó cada persona (2026-12-22)
//
// Esquema en docs/sql/038-avisos-estado.sql.
//
// getEstado    · los avisos leídos y los quitados de una persona, del más viejo al más nuevo
// read_guardar · guarda cambios: [{"id":"sin-diesel-812","leido":1,"oculto":0}, …]
//
// `read_guardar` empieza con «read» a propósito: así la bitácora la toma como consulta y no
// guarda un renglón por cada aviso que alguien abre.
//
// Leído nunca se deshace; quitado sí («Deshacer»), y solo cambia si `oculto` viene en el
// cambio. Se conservan los 2,000 más recientes por persona.
//
// Quién pide sale de `user_id` o del `_usuario` que manda la app. La API no tiene sesión real.

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once 'conexion.php';

header("Content-Type: application/json; charset=utf-8");

define('AVISOS_POR_PERSONA', 2000);
define('HOLGURA_DE_LIMPIEZA', 200);
define('CAMBIOS_POR_ENVIO', 300);
define('LARGO_AVISO_ID', 190);

function idDePersona() {
    $ids = [];
    foreach (['user_id', '_usuario'] as $campo) {
        $valor = $_POST[$campo] ?? '';
        if ($valor === '') continue;
        if (filter_var($valor, FILTER_VALIDATE_INT) === false || (int)$valor <= 0) throw new InvalidArgumentException('La persona no es válida.');
        $ids[] = (int)$valor;
    }
    if (!$ids) throw new InvalidArgumentException('No se sabe quién pide. Vuelve a iniciar sesión.');
    if (count(array_unique($ids)) > 1) throw new InvalidArgumentException('Solo puedes cambiar tus propios avisos.');
    return $ids[0];
}

function cambiosDeLaPeticion() {
    $lista = json_decode((string)($_POST['cambios'] ?? ''), true);
    if (!is_array($lista)) throw new InvalidArgumentException('Los cambios no son válidos.');
    if (count($lista) > CAMBIOS_POR_ENVIO) throw new InvalidArgumentException('Son demasiados cambios en un envío.');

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

function guardarCambios(PDO $db, $persona, array $cambios) {
    $cuenta = $db->prepare("SELECT 1 FROM Users_credentials WHERE id = ? AND COALESCE(active, 1) = 1");
    $cuenta->execute([$persona]);
    if (!$cuenta->fetchColumn()) throw new InvalidArgumentException('La cuenta no está activa.');

    $db->beginTransaction();
    try {
        $guardar = $db->prepare("
            INSERT INTO avisos_estado (usuario_id, aviso_id, leido, oculto, actualizado_en)
            VALUES (?, ?, ?, ?, UTC_TIMESTAMP())
            ON DUPLICATE KEY UPDATE
                leido = GREATEST(leido, VALUES(leido)),
                oculto = IF(? = 1, VALUES(oculto), oculto),
                actualizado_en = VALUES(actualizado_en)
        ");
        foreach ($cambios as $c) {
            $guardar->execute([$persona, $c['id'], $c['leido'], $c['oculto'] ?? 0, $c['oculto'] === null ? 0 : 1]);
        }

        $contar = $db->prepare("SELECT COUNT(*) FROM avisos_estado WHERE usuario_id = ?");
        $contar->execute([$persona]);
        $total = (int)$contar->fetchColumn();
        if ($total > AVISOS_POR_PERSONA + HOLGURA_DE_LIMPIEZA) {
            $sobran = $total - AVISOS_POR_PERSONA;
            $limpiar = $db->prepare("DELETE FROM avisos_estado WHERE usuario_id = ? ORDER BY actualizado_en ASC LIMIT $sobran");
            $limpiar->execute([$persona]);
        }
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}

function estadoDe(PDO $db, $persona) {
    $stmt = $db->prepare("
        SELECT aviso_id, leido, oculto FROM avisos_estado
         WHERE usuario_id = ?
      ORDER BY actualizado_en DESC
         LIMIT " . AVISOS_POR_PERSONA);
    $stmt->execute([$persona]);

    $leidos = [];
    $ocultos = [];
    foreach (array_reverse($stmt->fetchAll(PDO::FETCH_ASSOC)) as $fila) {
        if ((int)$fila['leido'] === 1) $leidos[] = (string)$fila['aviso_id'];
        if ((int)$fila['oculto'] === 1) $ocultos[] = (string)$fila['aviso_id'];
    }
    return ['leidos' => $leidos, 'ocultos' => $ocultos];
}

try {
    $op = $_POST['op'] ?? '';
    if (!in_array($op, ['getEstado', 'read_guardar'], true)) throw new InvalidArgumentException('Operación no reconocida.');

    $persona = idDePersona();
    $cambios = $op === 'read_guardar' ? cambiosDeLaPeticion() : [];
    $db = (new Conexion())->getConnection();
    $db->exec("SET NAMES utf8mb4");

    if ($op === 'read_guardar') {
        guardarCambios($db, $persona, $cambios);
        echo json_encode(['status' => 'success', 'guardados' => count($cambios)]);
    } else {
        echo json_encode(['status' => 'success'] + estadoDe($db, $persona), JSON_UNESCAPED_UNICODE);
    }
} catch (InvalidArgumentException $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    echo json_encode(['status' => 'error', 'message' => 'No se pudo consultar lo leído en la campana.']);
}
