<?php
// Solicitudes para eliminar gastos del Administrador gastos (2026-12-18)
//
// Esquema en docs/sql/036-solicitudes-eliminar-gastos.sql.
//
// pendientes_ids · los gastos que tienen una solicitud pendiente (para marcarlos en la tabla)
// crear          · pide eliminar un gasto, con el motivo
// listar         · solicitudes pendientes o resueltas en los últimos 30 días (para quien revisa)
// resolver       · aprueba o rechaza una solicitud
// mias           · las solicitudes de quien pide: pendientes y resueltas en 14 días (avisos)
//
// Aprobar no borra aquí: la app primero elimina el gasto con save_expense.php → deleteExpense,
// como siempre, y después marca la solicitud. `resolver` con `aprobar` exige que el gasto ya
// esté eliminado (deleted_at o que ya no exista), para que nunca quede «aprobada» con el gasto
// vivo.
//
// Permisos: `listar` y `resolver` piden ser Admin o tener `gastos_eliminar`. Quién pide sale
// del `_usuario` que manda la app. La API no tiene sesión real: esto ordena el uso de la app,
// no frena a alguien con curl.
//
// Las fechas se guardan y se devuelven en UTC (MySQL corre en hora de Arizona).

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once 'conexion.php';

header("Content-Type: application/json; charset=utf-8");

define('PERMISO_ELIMINAR', 'gastos_eliminar');
define('LARGO_MINIMO_MOTIVO', 10);
define('LARGO_MAXIMO_TEXTO', 500);
define('DIAS_RESUELTAS', 30);
define('DIAS_MIAS', 14);

class ErrorSolicitud extends Exception {
    public $codigo;
    public function __construct($codigo, $mensaje) {
        parent::__construct($mensaje);
        $this->codigo = $codigo;
    }
}

function responder($datos) {
    echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit();
}

function fallar($codigo, $mensaje) {
    throw new ErrorSolicitud($codigo, $mensaje);
}

function entero($valor) {
    return filter_var($valor, FILTER_VALIDATE_INT) !== false && (int)$valor > 0 ? (int)$valor : null;
}

function textoLimpio($valor) {
    return mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$valor)), 0, LARGO_MAXIMO_TEXTO);
}

function cuentaActiva(PDO $db, $usuarioId) {
    if (!$usuarioId) return null;
    $stmt = $db->prepare("SELECT id, name, type FROM Users_credentials WHERE id = ? AND COALESCE(active, 1) = 1");
    $stmt->execute([$usuarioId]);
    return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
}

function puedeEliminar(PDO $db, $cuenta) {
    if (!$cuenta) return false;
    if (strtolower(trim($cuenta['type'] ?? '')) === 'admin') return true;
    $stmt = $db->prepare("
        SELECT 1 FROM user_feature_flags uff
          JOIN features f ON f.feature_id = uff.feature_id
         WHERE uff.user_id = ? AND uff.enabled = 1 AND f.feature_key = ?
    ");
    $stmt->execute([(int)$cuenta['id'], PERMISO_ELIMINAR]);
    return (bool)$stmt->fetchColumn();
}

function exigirRevisor(PDO $db, $cuenta) {
    if (!$cuenta) fallar(401, 'No se sabe quién pide. Vuelve a iniciar sesión.');
    if (!puedeEliminar($db, $cuenta)) fallar(403, 'No tienes permiso para revisar solicitudes de eliminación.');
}

function hace($dias) {
    return gmdate('Y-m-d H:i:s', time() - $dias * 86400);
}

const COLUMNAS_SOLICITUD = "
    s.id, s.id_gasto, s.motivo, s.solicitado_por, s.solicitado_en, s.estado,
    s.revisado_por, s.revisado_en, s.nota_revision,
    sol.name AS solicitante, rev.name AS revisor,
    g.fecha_gasto, g.proveedor, g.descripcion, g.monto_total, g.moneda, g.pais,
    (g.id_gasto IS NULL OR g.deleted_at IS NOT NULL) AS gasto_eliminado";

const UNIONES_SOLICITUD = "
    FROM gastos_solicitudes_eliminacion s
    LEFT JOIN gastos g ON g.id_gasto = s.id_gasto
    LEFT JOIN Users_credentials sol ON sol.id = s.solicitado_por
    LEFT JOIN Users_credentials rev ON rev.id = s.revisado_por";

function filaDeSolicitud($f) {
    return [
        'id'              => (string)$f['id'],
        'id_gasto'        => (string)$f['id_gasto'],
        'motivo'          => $f['motivo'],
        'solicitado_por'  => (string)$f['solicitado_por'],
        'solicitante'     => $f['solicitante'],
        'solicitado_en'   => $f['solicitado_en'],
        'estado'          => $f['estado'],
        'revisado_por'    => $f['revisado_por'] === null ? null : (string)$f['revisado_por'],
        'revisor'         => $f['revisor'],
        'revisado_en'     => $f['revisado_en'],
        'nota_revision'   => $f['nota_revision'],
        'gasto'           => [
            'fecha'       => $f['fecha_gasto'],
            'proveedor'   => $f['proveedor'],
            'descripcion' => $f['descripcion'],
            'monto'       => $f['monto_total'] === null ? null : (float)$f['monto_total'],
            'moneda'      => $f['moneda'],
            'pais'        => $f['pais'],
            'eliminado'   => (bool)(int)$f['gasto_eliminado'],
        ],
    ];
}

function opPendientesIds(PDO $db) {
    $ids = $db->query("SELECT DISTINCT id_gasto FROM gastos_solicitudes_eliminacion WHERE estado = 'pendiente'")
              ->fetchAll(PDO::FETCH_COLUMN);
    responder(['status' => 'success', 'ids' => array_map('strval', $ids)]);
}

function opCrear(PDO $db, $cuenta) {
    if (!$cuenta) fallar(401, 'No se sabe quién pide. Vuelve a iniciar sesión.');
    $idGasto = entero($_POST['id_gasto'] ?? '');
    if (!$idGasto) fallar(400, 'Falta el gasto.');
    $motivo = textoLimpio($_POST['motivo'] ?? '');
    if (mb_strlen($motivo) < LARGO_MINIMO_MOTIVO) fallar(400, 'Explica por qué hay que eliminar el gasto (al menos ' . LARGO_MINIMO_MOTIVO . ' letras).');

    $stmt = $db->prepare("SELECT id_gasto FROM gastos WHERE id_gasto = ? AND deleted_at IS NULL");
    $stmt->execute([$idGasto]);
    if (!$stmt->fetchColumn()) fallar(404, 'Ese gasto no existe o ya se eliminó.');

    $stmt = $db->prepare("SELECT id FROM gastos_solicitudes_eliminacion WHERE id_gasto = ? AND estado = 'pendiente'");
    $stmt->execute([$idGasto]);
    if ($stmt->fetchColumn()) fallar(409, 'Ya hay una solicitud pendiente para este gasto.');

    $stmt = $db->prepare("
        INSERT INTO gastos_solicitudes_eliminacion (id_gasto, motivo, solicitado_por, solicitado_en)
        VALUES (?, ?, ?, UTC_TIMESTAMP())
    ");
    $stmt->execute([$idGasto, $motivo, (int)$cuenta['id']]);
    responder(['status' => 'success', 'id' => (string)$db->lastInsertId()]);
}

function opListar(PDO $db, $cuenta) {
    exigirRevisor($db, $cuenta);
    $resueltas = ($_POST['estado'] ?? 'pendiente') === 'resueltas';
    if ($resueltas) {
        $stmt = $db->prepare("SELECT " . COLUMNAS_SOLICITUD . UNIONES_SOLICITUD . "
             WHERE s.estado <> 'pendiente' AND s.revisado_en >= ?
             ORDER BY s.revisado_en DESC");
        $stmt->execute([hace(DIAS_RESUELTAS)]);
    } else {
        $stmt = $db->query("SELECT " . COLUMNAS_SOLICITUD . UNIONES_SOLICITUD . "
             WHERE s.estado = 'pendiente'
             ORDER BY s.solicitado_en ASC");
    }
    responder(['status' => 'success', 'solicitudes' => array_map('filaDeSolicitud', $stmt->fetchAll(PDO::FETCH_ASSOC))]);
}

function opResolver(PDO $db, $cuenta) {
    exigirRevisor($db, $cuenta);
    $id = entero($_POST['id'] ?? '');
    if (!$id) fallar(400, 'Falta la solicitud.');
    $decision = (string)($_POST['decision'] ?? '');
    if (!in_array($decision, ['aprobar', 'rechazar'], true)) fallar(400, 'La decisión no es válida.');
    $nota = textoLimpio($_POST['nota'] ?? '');

    $stmt = $db->prepare("SELECT " . COLUMNAS_SOLICITUD . UNIONES_SOLICITUD . " WHERE s.id = ?");
    $stmt->execute([$id]);
    $fila = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$fila) fallar(404, 'Esa solicitud no existe.');
    if ($fila['estado'] !== 'pendiente') fallar(409, 'Esa solicitud ya se resolvió.');
    if ($decision === 'aprobar' && !(int)$fila['gasto_eliminado']) {
        fallar(409, 'El gasto sigue activo: elimínalo antes de aprobar la solicitud.');
    }

    $stmt = $db->prepare("
        UPDATE gastos_solicitudes_eliminacion
           SET estado = ?, revisado_por = ?, revisado_en = UTC_TIMESTAMP(), nota_revision = ?
         WHERE id = ? AND estado = 'pendiente'
    ");
    $stmt->execute([$decision === 'aprobar' ? 'aprobada' : 'rechazada', (int)$cuenta['id'], $nota === '' ? null : $nota, $id]);
    responder(['status' => 'success']);
}

function opMias(PDO $db, $cuenta) {
    if (!$cuenta) fallar(401, 'No se sabe quién pide. Vuelve a iniciar sesión.');
    $stmt = $db->prepare("SELECT " . COLUMNAS_SOLICITUD . UNIONES_SOLICITUD . "
         WHERE s.solicitado_por = ? AND (s.estado = 'pendiente' OR s.revisado_en >= ?)
         ORDER BY COALESCE(s.revisado_en, s.solicitado_en) DESC");
    $stmt->execute([(int)$cuenta['id'], hace(DIAS_MIAS)]);
    responder(['status' => 'success', 'solicitudes' => array_map('filaDeSolicitud', $stmt->fetchAll(PDO::FETCH_ASSOC))]);
}

try {
    $conexion = new Conexion();
    $db = $conexion->getConnection();
    if (!$db) fallar(500, 'No se pudo conectar a la base de datos.');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->exec("SET NAMES utf8mb4");

    $cuenta = cuentaActiva($db, entero($_POST['_usuario'] ?? ''));

    switch ($_POST['op'] ?? '') {
        case 'pendientes_ids': opPendientesIds($db); break;
        case 'crear':          opCrear($db, $cuenta); break;
        case 'listar':         opListar($db, $cuenta); break;
        case 'resolver':       opResolver($db, $cuenta); break;
        case 'mias':           opMias($db, $cuenta); break;
        default:               fallar(400, 'Operación no válida.');
    }
} catch (ErrorSolicitud $e) {
    http_response_code($e->codigo);
    responder(['status' => 'error', 'message' => $e->getMessage()]);
} catch (Throwable $e) {
    http_response_code(500);
    responder(['status' => 'error', 'message' => 'Error en solicitudes: ' . $e->getMessage()]);
}
