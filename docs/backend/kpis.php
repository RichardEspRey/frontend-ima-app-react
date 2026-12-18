<?php
// KPIs · indicadores por mes que cada persona ve en Inicio
//
// Esquema en docs/sql/026-kpis.sql.
//
// mios           · los KPIs que tiene asignados quien pide (_usuario), con sus últimos 12 meses
// catalogo       · todos los KPIs activos con sus últimos 12 meses (Gestor de KPIs)
// suscriptores   · quién ve cada KPI y la lista de personas que se pueden asignar
// suscribir      · le asigna un KPI a una persona
// desuscribir    · se lo quita
// guardar_meta   · cambia la meta y la fecha base de un KPI
//
// Cada KPI es una fila de `kpis` más una función en CALCULOS que recibe ($db, $base, $desde,
// $hasta) y devuelve [ 'YYYY-MM' => valor ]. Un KPI nuevo: la fila en SQL y la función; el
// front no cambia. Si el KPI no se calcula sobre viajes, su base_fecha va en NULL y la
// función ignora $base. Para un KPI de otra tabla basta con agrupar por
// DATE_FORMAT(fecha, '%Y-%m') y filtrar `fecha >= ? AND fecha < ?` (ver porMes).
//
// Un viaje cae en el mes de su fecha base: 'regreso' es trips.return_date y 'salida' es la
// fecha de salida más temprana de sus etapas (date_of_departure, o loading_date si falta).
// Solo cuentan los viajes completados. `sin_fecha` dice cuántos viajes completados creados en
// los 12 meses no tienen esa fecha y por eso no aparecen en ningún mes.
//
// Los KPIs de POR_ETAPA (2026-12-16) no fechan el viaje sino cada etapa: 'regreso' es la fecha
// de entrega de la etapa y 'salida' la de carga (cada una cae a la otra si falta). Cuentan las
// etapas con carga ya entregadas (entrega, o carga si falta, de hoy o antes) aunque el viaje
// siga abierto, como la facturación de Reportes. `cuenta` le dice al front si los números son
// de viajes o de etapas, y `sin_fecha` cuenta etapas sin ninguna de las dos fechas.
//
// Desde el 2026-12-17 las tarifas van por país del viaje (trips.country_code): `ingresos_tarifa`
// suma solo viajes US e `ingresos_tarifa_mx` solo MX. Las dos en USD, la tarifa tal cual.
//
// `diesel_galon` (2026-12-17) es el precio del diesel por galón ponderado: lo que cobró Fleet
// One entre los galones de esas mismas cargas, por mes de `diesel.fecha`. Es la misma cuenta
// que la gráfica «Precio del diesel por galón» de Reports (`chart_diesel_cost`), sin redondear.
// Solo entran las cargas con Fleet One capturado; `cuenta` = 'cargas' y `sin_fecha` dice
// cuántas cargas de los 12 meses siguen sin él (sin contar las que en Diesel están marcadas
// para usar el Total, `diesel_fuente_margen.usar_fleetone = 0`). No depende de viajes, así
// que su `base_fecha` va en NULL.
//
// Los meses se calculan en hora de Monterrey: MySQL corre en Arizona y su NOW() va una hora
// atrás, así que el rango se arma en PHP y se manda como parámetro.
//
// Permisos: `catalogo`, `suscriptores`, `suscribir` y `desuscribir` piden `kpis_gestor`;
// `guardar_meta` pide `kpis_metas`; `mios` solo necesita saber quién pide. Se comprueba con el
// `_usuario` que manda la app. La API no tiene sesión real: esto evita errores de uso, no frena
// a alguien con curl.
//
// No cambia ningún endpoint existente: la app móvil no se entera.

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include_once 'conexion.php';

header("Content-Type: application/json; charset=utf-8");

define('PERMISO_GESTOR', 'kpis_gestor');
define('PERMISO_METAS', 'kpis_metas');
define('MESES', 12);
define('ZONA', 'America/Monterrey');

class ErrorKpi extends Exception {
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
    throw new ErrorKpi($codigo, $mensaje);
}

function entero($valor) {
    return filter_var($valor, FILTER_VALIDATE_INT) !== false ? (int)$valor : null;
}

function permisosDe(PDO $db, $usuarioId) {
    if (!$usuarioId) return [];
    $stmt = $db->prepare("
        SELECT f.feature_key
          FROM Users_credentials uc
          JOIN user_feature_flags uff ON uff.user_id = uc.id AND uff.enabled = 1
          JOIN features f ON f.feature_id = uff.feature_id
         WHERE uc.id = ? AND COALESCE(uc.active, 1) = 1
    ");
    $stmt->execute([$usuarioId]);
    return array_flip($stmt->fetchAll(PDO::FETCH_COLUMN));
}

function exigir(array $permisos, $permiso) {
    if (!isset($permisos[$permiso])) fallar(403, 'No tienes permiso para esta acción.');
}

// Los últimos MESES meses, el actual incluido: [ ['2026-01', ...], desde, hasta (exclusivo) ].
function rangoMeses() {
    $zona = new DateTimeZone(ZONA);
    $inicioMes = new DateTime('first day of this month 00:00:00', $zona);
    $desde = (clone $inicioMes)->modify('-' . (MESES - 1) . ' months');
    $hasta = (clone $inicioMes)->modify('+1 month');
    $meses = [];
    for ($m = clone $desde; $m < $hasta; $m->modify('+1 month')) $meses[] = $m->format('Y-m');
    return [$meses, $desde->format('Y-m-d'), $hasta->format('Y-m-d')];
}

function fechaDelViaje($base) {
    if ($base === 'salida') {
        return "(SELECT MIN(COALESCE(ts2.date_of_departure, ts2.loading_date))
                   FROM trip_stages ts2 WHERE ts2.trip_id = t.trip_id)";
    }
    return "t.return_date";
}

function viajesCompletados($base) {
    return "SELECT t.trip_id, " . fechaDelViaje($base) . " AS fecha
              FROM trips t
             WHERE t.status IN ('Completed', 'Completado')";
}

function porMes(PDO $db, $sql, $desde, $hasta) {
    $stmt = $db->prepare($sql);
    $stmt->execute([$desde, $hasta]);
    $valores = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $f) $valores[$f['mes']] = (float)$f['valor'];
    return $valores;
}

function calculoViajes(PDO $db, $base, $desde, $hasta) {
    return porMes($db, "
        SELECT DATE_FORMAT(v.fecha, '%Y-%m') AS mes, COUNT(*) AS valor
          FROM (" . viajesCompletados($base) . ") v
         WHERE v.fecha >= ? AND v.fecha < ?
         GROUP BY mes
    ", $desde, $hasta);
}

function calculoMillasVacias(PDO $db, $base, $desde, $hasta) {
    return porMes($db, "
        SELECT DATE_FORMAT(v.fecha, '%Y-%m') AS mes, SUM(COALESCE(ts.millas_pcmiller_practicas, 0)) AS valor
          FROM (" . viajesCompletados($base) . ") v
          JOIN trip_stages ts ON ts.trip_id = v.trip_id AND ts.stageType = 'emptyMileage'
         WHERE v.fecha >= ? AND v.fecha < ?
         GROUP BY mes
    ", $desde, $hasta);
}

const ESTADOS_DE_VIAJE = "'Up Coming', 'In Transit', 'Almost Over', 'Completed', 'Completado'";

function etapasConCarga() {
    return "SELECT ts.trip_stage_id, ts.trip_id, ts.loading_date, ts.delivery_date, ts.rate_tarifa, t.country_code
              FROM trip_stages ts
              JOIN trips t ON t.trip_id = ts.trip_id
             WHERE t.status IN (" . ESTADOS_DE_VIAJE . ")
               AND COALESCE(ts.stageType, '') <> 'emptyMileage'";
}

function fechaDeEtapa($base) {
    return $base === 'salida'
        ? "COALESCE(e.loading_date, e.delivery_date)"
        : "COALESCE(e.delivery_date, e.loading_date)";
}

function hoyEnMonterrey() {
    return (new DateTime('today', new DateTimeZone(ZONA)))->format('Y-m-d');
}

function tarifasPorPais(PDO $db, $pais, $base, $desde, $hasta) {
    $stmt = $db->prepare("
        SELECT DATE_FORMAT(" . fechaDeEtapa($base) . ", '%Y-%m') AS mes, SUM(COALESCE(e.rate_tarifa, 0)) AS valor
          FROM (" . etapasConCarga() . ") e
         WHERE e.country_code = ?
           AND " . fechaDeEtapa($base) . " >= ? AND " . fechaDeEtapa($base) . " < ?
           AND COALESCE(e.delivery_date, e.loading_date) <= ?
         GROUP BY mes
    ");
    $stmt->execute([$pais, $desde, $hasta, hoyEnMonterrey()]);
    $valores = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $f) $valores[$f['mes']] = (float)$f['valor'];
    return $valores;
}

function calculoTarifasUS(PDO $db, $base, $desde, $hasta) {
    return tarifasPorPais($db, 'US', $base, $desde, $hasta);
}

function calculoTarifasMX(PDO $db, $base, $desde, $hasta) {
    return tarifasPorPais($db, 'MX', $base, $desde, $hasta);
}

function etapasSinFecha(PDO $db, $pais, $desde, $hasta) {
    $stmt = $db->prepare("
        SELECT COUNT(*)
          FROM (" . etapasConCarga() . ") e
          JOIN trips t2 ON t2.trip_id = e.trip_id
         WHERE e.loading_date IS NULL AND e.delivery_date IS NULL
           AND e.country_code = ?
           AND t2.creation_date >= ? AND t2.creation_date < ?
    ");
    $stmt->execute([$pais, $desde, $hasta]);
    return (int)$stmt->fetchColumn();
}

function calculoDieselGalon(PDO $db, $base, $desde, $hasta) {
    return porMes($db, "
        SELECT DATE_FORMAT(d.fecha, '%Y-%m') AS mes, SUM(d.fleetone) / SUM(d.galones) AS valor
          FROM diesel d
         WHERE d.fleetone > 0 AND d.galones > 0
           AND d.fecha >= ? AND d.fecha < ?
         GROUP BY mes
    ", $desde, $hasta);
}

function cargasSinFleetOne(PDO $db, $desde, $hasta) {
    $stmt = $db->prepare("
        SELECT COUNT(*)
          FROM diesel d
          LEFT JOIN diesel_fuente_margen f ON f.diesel_id = d.id
         WHERE (d.fleetone IS NULL OR d.fleetone <= 0)
           AND COALESCE(f.usar_fleetone, 1) = 1
           AND d.galones > 0
           AND d.fecha >= ? AND d.fecha < ?
    ");
    $stmt->execute([$desde, $hasta]);
    return (int)$stmt->fetchColumn();
}

define('POR_CARGA', ['diesel_galon']);

define('POR_ETAPA', [
    'ingresos_tarifa'    => 'US',
    'ingresos_tarifa_mx' => 'MX',
]);

define('CALCULOS', [
    'viajes_completados' => 'calculoViajes',
    'millas_vacias'      => 'calculoMillasVacias',
    'ingresos_tarifa'    => 'calculoTarifasUS',
    'ingresos_tarifa_mx' => 'calculoTarifasMX',
    'diesel_galon'       => 'calculoDieselGalon',
]);

// Viajes completados que se crearon dentro de los 12 meses pero no tienen la fecha base:
// no caen en ninguna barra. Se acota por creation_date porque sin fecha base no hay otra
// forma de saber de qué mes son; así no se cuentan los que se cargaron en 2025.
function sinFecha(PDO $db, $base, $desde, $hasta) {
    $stmt = $db->prepare("
        SELECT COUNT(*)
          FROM (" . viajesCompletados($base) . ") v
          JOIN trips t2 ON t2.trip_id = v.trip_id
         WHERE v.fecha IS NULL AND t2.creation_date >= ? AND t2.creation_date < ?
    ");
    $stmt->execute([$desde, $hasta]);
    return (int)$stmt->fetchColumn();
}

function conSerie(PDO $db, array $kpis) {
    [$meses, $desde, $hasta] = rangoMeses();
    $sinFecha = [];
    $salida = [];
    foreach ($kpis as $k) {
        $calculo = CALCULOS[$k['clave']] ?? null;
        if (!$calculo) continue;
        $base = $k['base_fecha'];
        $porEtapa = array_key_exists($k['clave'], POR_ETAPA);
        $porCarga = in_array($k['clave'], POR_CARGA, true);
        $pais = $porEtapa ? POR_ETAPA[$k['clave']] : null;
        $valores = $calculo($db, $base, $desde, $hasta);
        $llave = $porCarga ? 'cargas' : ($porEtapa ? 'etapas-' . $pais : $base);
        if ($porCarga && !isset($sinFecha[$llave])) {
            $sinFecha[$llave] = cargasSinFleetOne($db, $desde, $hasta);
        } elseif ($base !== null && !isset($sinFecha[$llave])) {
            $sinFecha[$llave] = $porEtapa ? etapasSinFecha($db, $pais, $desde, $hasta) : sinFecha($db, $base, $desde, $hasta);
        }
        $salida[] = [
            'clave'       => $k['clave'],
            'modulo'      => $k['modulo'],
            'decimales'   => (int)$k['decimales'],
            'nombre'      => $k['nombre'],
            'descripcion' => $k['descripcion'],
            'unidad'      => $k['unidad'],
            'sentido'     => $k['sentido'],
            'meta'        => $k['meta'] === null ? null : (float)$k['meta'],
            'base_fecha'  => $base,
            'cuenta'      => $porCarga ? 'cargas' : ($porEtapa ? 'etapas' : 'viajes'),
            'sin_fecha'   => $sinFecha[$llave] ?? 0,
            'serie'       => array_map(function ($mes) use ($valores) { return ['mes' => $mes, 'valor' => $valores[$mes] ?? 0]; }, $meses),
        ];
    }
    return $salida;
}

const COLUMNAS_KPI = "k.clave, k.modulo, k.nombre, k.descripcion, k.unidad, k.decimales, k.sentido, k.meta, k.base_fecha";

function opMios(PDO $db, $usuarioId) {
    if (!$usuarioId) fallar(401, 'No se sabe quién pide. Vuelve a iniciar sesión.');
    $stmt = $db->prepare("
        SELECT " . COLUMNAS_KPI . "
          FROM kpis k
          JOIN kpi_suscriptores s ON s.kpi_clave = k.clave AND s.user_id = ?
         WHERE k.activo = 1
         ORDER BY k.modulo, k.orden, k.nombre
    ");
    $stmt->execute([$usuarioId]);
    responder(['status' => 'success', 'kpis' => conSerie($db, $stmt->fetchAll(PDO::FETCH_ASSOC))]);
}

function opCatalogo(PDO $db, array $permisos) {
    if (!isset($permisos[PERMISO_GESTOR]) && !isset($permisos[PERMISO_METAS])) {
        fallar(403, 'No tienes permiso para esta acción.');
    }
    $kpis = $db->query("SELECT " . COLUMNAS_KPI . " FROM kpis k WHERE k.activo = 1 ORDER BY k.modulo, k.orden, k.nombre")
               ->fetchAll(PDO::FETCH_ASSOC);
    responder(['status' => 'success', 'kpis' => conSerie($db, $kpis)]);
}

function opSuscriptores(PDO $db, array $permisos) {
    exigir($permisos, PERMISO_GESTOR);
    $suscripciones = $db->query("
        SELECT s.kpi_clave, s.user_id
          FROM kpi_suscriptores s
          JOIN kpis k ON k.clave = s.kpi_clave AND k.activo = 1
    ")->fetchAll(PDO::FETCH_ASSOC);
    $personas = $db->query("
        SELECT id, name, user, type
          FROM Users_credentials
         WHERE COALESCE(active, 1) = 1 AND LOWER(TRIM(COALESCE(type, ''))) <> 'driver'
         ORDER BY name
    ")->fetchAll(PDO::FETCH_ASSOC);
    responder([
        'status'        => 'success',
        'suscripciones' => array_map(function ($s) { return ['kpi' => $s['kpi_clave'], 'user_id' => (int)$s['user_id']]; }, $suscripciones),
        'personas'      => array_map(function ($p) { return ['id' => (int)$p['id'], 'name' => $p['name'], 'user' => $p['user'], 'type' => $p['type']]; }, $personas),
    ]);
}

function kpiExistente(PDO $db, $clave) {
    $stmt = $db->prepare("SELECT clave, base_fecha FROM kpis WHERE clave = ? AND activo = 1");
    $stmt->execute([$clave]);
    $kpi = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$kpi) fallar(404, 'Ese KPI no existe.');
    return $kpi;
}

function opSuscribir(PDO $db, array $permisos, $usuarioId, $dentro) {
    exigir($permisos, PERMISO_GESTOR);
    $clave = kpiExistente($db, (string)($_POST['kpi'] ?? ''))['clave'];
    $userId = entero($_POST['user_id'] ?? '');
    if (!$userId) fallar(400, 'Falta la persona.');
    if ($dentro) {
        $stmt = $db->prepare("INSERT IGNORE INTO kpi_suscriptores (kpi_clave, user_id, creado_por) VALUES (?, ?, ?)");
        $stmt->execute([$clave, $userId, $usuarioId]);
    } else {
        $stmt = $db->prepare("DELETE FROM kpi_suscriptores WHERE kpi_clave = ? AND user_id = ?");
        $stmt->execute([$clave, $userId]);
    }
    responder(['status' => 'success']);
}

function opGuardarMeta(PDO $db, array $permisos, $usuarioId) {
    exigir($permisos, PERMISO_METAS);
    $kpi = kpiExistente($db, (string)($_POST['kpi'] ?? ''));
    $clave = $kpi['clave'];

    $texto = trim((string)($_POST['meta'] ?? ''));
    $meta = null;
    if ($texto !== '') {
        if (!is_numeric($texto) || (float)$texto < 0) fallar(400, 'La meta tiene que ser un número de 0 en adelante.');
        $meta = round((float)$texto, 2);
    }

    $base = $kpi['base_fecha'];
    if ($base !== null) {
        $base = (string)($_POST['base_fecha'] ?? $base);
        if (!in_array($base, ['regreso', 'salida'], true)) fallar(400, 'La fecha base no es válida.');
    }

    $stmt = $db->prepare("
        UPDATE kpis SET meta = ?, base_fecha = ?, actualizado_por = ?, actualizado_en = CURRENT_TIMESTAMP
         WHERE clave = ?
    ");
    $stmt->execute([$meta, $base, $usuarioId, $clave]);
    responder(['status' => 'success']);
}

try {
    $conexion = new Conexion();
    $db = $conexion->getConnection();
    if (!$db) fallar(500, 'No se pudo conectar a la base de datos.');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->exec("SET NAMES utf8mb4");

    $usuarioId = entero($_POST['_usuario'] ?? '');
    $permisos = permisosDe($db, $usuarioId);

    switch ($_POST['op'] ?? '') {
        case 'mios':         opMios($db, $usuarioId); break;
        case 'catalogo':     opCatalogo($db, $permisos); break;
        case 'suscriptores': opSuscriptores($db, $permisos); break;
        case 'suscribir':    opSuscribir($db, $permisos, $usuarioId, true); break;
        case 'desuscribir':  opSuscribir($db, $permisos, $usuarioId, false); break;
        case 'guardar_meta': opGuardarMeta($db, $permisos, $usuarioId); break;
        default:             fallar(400, 'Operación no válida.');
    }
} catch (ErrorKpi $e) {
    http_response_code($e->codigo);
    responder(['status' => 'error', 'message' => $e->getMessage()]);
} catch (Throwable $e) {
    http_response_code(500);
    responder(['status' => 'error', 'message' => 'Error en KPIs: ' . $e->getMessage()]);
}
