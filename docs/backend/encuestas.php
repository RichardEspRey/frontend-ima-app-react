<?php
// Encuestas · calificar a alguien (hoy, conductores) sobre algo (hoy, viajes)
//
// Esquema en docs/sql/023-encuestas.sql; diseño en docs/refactor/13-ENCUESTAS.md.
//
// paraEvento     · las encuestas que pide una acción (viaje.salida, viaje.almost_over) en
//                  un contexto, con preguntas, opciones y los sujetos que faltan
// guardar        · guarda una encuesta llenada para uno o varios sujetos, todo o nada
// pendientes     · lo que falta responder, de las encuestas con genera_pendientes = 1
//                  (SQL 024: «Antes del viaje» no genera; se contesta al dar salida)
// respondidas    · lista paginada de respuestas con su promedio
// detalle        · una respuesta, pregunta por pregunta
// calificaciones · promedio de cada sujeto (general y por categoría)
// catalogo       · encuestas activas con sus preguntas y escala
//
// Cómo crece sin tocar lo que ya funciona:
// · Otra encuesta sobre viajes y conductores: solo filas en el SQL.
// · Otra acción que pida encuestas: un evento nuevo en ContextoViaje::ESTATUS_POR_EVENTO.
// · Otro módulo (órdenes de servicio, inspecciones…): una clase que implemente
//   ContextoEncuesta y una línea en contextos().
// · Calificar a otra cosa (camiones, proveedores…): una clase que implemente
//   SujetoEncuesta y una línea en sujetos().
//
// Permisos: responder exige el switch de la encuesta (encuestas.permiso); las consultas
// de la pantalla exigen `encuestas_ver`; `calificaciones` y `paraEvento` son de lectura
// y no piden permiso. Se comprueba con el `_usuario` que manda la app. La API no tiene
// sesión real: esto evita errores de uso, no frena a alguien con curl.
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

define('PERMISO_VER', 'encuestas_ver');
define('POR_PAGINA_MAXIMO', 100);

class ErrorEncuesta extends Exception {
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
    throw new ErrorEncuesta($codigo, $mensaje);
}

function entero($valor) {
    return filter_var($valor, FILTER_VALIDATE_INT) !== false ? (int)$valor : null;
}

function marcadores(array $lista) {
    return implode(',', array_fill(0, count($lista), '?'));
}


interface ContextoEncuesta {
    public function sujetosDe(PDO $db, $contextoId);
    public function pendientes(PDO $db, array $encuesta);
    public function etiquetas(PDO $db, array $ids);
}

interface SujetoEncuesta {
    public function nombres(PDO $db, array $ids);
}


class ContextoViaje implements ContextoEncuesta {
    const ESTATUS_POR_EVENTO = [
        'viaje.salida'      => ['In Transit', 'Almost Over', 'Completed'],
        'viaje.almost_over' => ['Almost Over', 'Completed'],
    ];

    const NOMENCLATURA = "CASE WHEN t.is_transnational = 1
             THEN CONCAT(t.trip_number, '-', t.country_code, '-', t.transnational_number, 'T', t.movement_number, '-', t.trip_year)
             ELSE CONCAT(t.trip_number, '-', t.country_code, '-', t.trip_year)
        END";

    public function sujetosDe(PDO $db, $contextoId) {
        $stmt = $db->prepare("
            SELECT d.driver_id AS id, d.nombre
              FROM trips t
              JOIN drivers d ON d.driver_id IN (t.driver_id, t.driver_id_second)
             WHERE t.trip_id = ?
             ORDER BY d.driver_id = t.driver_id DESC
        ");
        $stmt->execute([$contextoId]);
        return array_map(function ($f) {
            return ['id' => (int)$f['id'], 'nombre' => trim((string)$f['nombre'])];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function pendientes(PDO $db, array $encuesta) {
        $estatus = self::ESTATUS_POR_EVENTO[$encuesta['evento']] ?? null;
        if (!$estatus) return [];

        $stmt = $db->prepare("
            SELECT t.trip_id AS contexto_id,
                   " . self::NOMENCLATURA . " AS contexto,
                   t.status AS estatus,
                   d.driver_id AS sujeto_id,
                   d.nombre AS sujeto,
                   t.creation_date AS creado
              FROM trips t
              JOIN drivers d ON d.driver_id IN (t.driver_id, t.driver_id_second)
             WHERE t.status IN (" . marcadores($estatus) . ")
               AND t.creation_date >= ?
               AND NOT EXISTS (SELECT 1 FROM encuesta_respuestas r
                                WHERE r.encuesta_id = ?
                                  AND r.contexto_id = t.trip_id
                                  AND r.sujeto_id = d.driver_id)
             ORDER BY t.trip_id DESC, d.driver_id
        ");
        $stmt->execute(array_merge($estatus, [$encuesta['aplica_desde'], (int)$encuesta['id']]));
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function etiquetas(PDO $db, array $ids) {
        if (!$ids) return [];
        $stmt = $db->prepare("SELECT t.trip_id, " . self::NOMENCLATURA . " AS etiqueta FROM trips t WHERE t.trip_id IN (" . marcadores($ids) . ")");
        $stmt->execute(array_values($ids));
        $mapa = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $f) $mapa[(int)$f['trip_id']] = $f['etiqueta'];
        return $mapa;
    }
}

class SujetoConductor implements SujetoEncuesta {
    public function nombres(PDO $db, array $ids) {
        if (!$ids) return [];
        $stmt = $db->prepare("SELECT driver_id, nombre FROM drivers WHERE driver_id IN (" . marcadores($ids) . ")");
        $stmt->execute(array_values($ids));
        $mapa = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $f) $mapa[(int)$f['driver_id']] = trim((string)$f['nombre']);
        return $mapa;
    }
}

function contextos() {
    return ['viaje' => new ContextoViaje()];
}

function sujetos() {
    return ['conductor' => new SujetoConductor()];
}

function contextoDe(array $encuesta) {
    $mapa = contextos();
    if (!isset($mapa[$encuesta['contexto_tipo']])) fallar(500, "La encuesta usa un contexto desconocido: {$encuesta['contexto_tipo']}.");
    return $mapa[$encuesta['contexto_tipo']];
}

function sujetoDe(array $encuesta) {
    $mapa = sujetos();
    if (!isset($mapa[$encuesta['sujeto_tipo']])) fallar(500, "La encuesta califica a un sujeto desconocido: {$encuesta['sujeto_tipo']}.");
    return $mapa[$encuesta['sujeto_tipo']];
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

function exigir(array $permisos, $clave, $mensaje) {
    if (!isset($permisos[$clave])) fallar(403, $mensaje);
}

function encuestasActivas(PDO $db, $evento = null) {
    $sql = "SELECT id, clave, nombre, descripcion, evento, contexto_tipo, sujeto_tipo, escala_id, permiso, aplica_desde, genera_pendientes, orden
              FROM encuestas WHERE activa = 1";
    $params = [];
    if ($evento !== null) { $sql .= " AND evento = ?"; $params[] = $evento; }
    $stmt = $db->prepare($sql . " ORDER BY orden, id");
    $stmt->execute($params);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function encuestaPorId(PDO $db, $id) {
    $stmt = $db->prepare("SELECT id, clave, nombre, evento, contexto_tipo, sujeto_tipo, escala_id, permiso, aplica_desde FROM encuestas WHERE id = ? AND activa = 1");
    $stmt->execute([$id]);
    $encuesta = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$encuesta) fallar(404, 'La encuesta no existe o está desactivada.');
    return $encuesta;
}

function preguntasDe(PDO $db, array $encuestaIds) {
    if (!$encuestaIds) return [];
    $stmt = $db->prepare("
        SELECT p.id, p.encuesta_id, p.texto, p.orden, c.id AS categoria_id, c.nombre AS categoria
          FROM encuesta_preguntas p
          JOIN encuesta_categorias c ON c.id = p.categoria_id
         WHERE p.activa = 1 AND p.encuesta_id IN (" . marcadores($encuestaIds) . ")
         ORDER BY p.encuesta_id, p.orden, p.id
    ");
    $stmt->execute(array_values($encuestaIds));
    $porEncuesta = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $p) {
        $porEncuesta[(int)$p['encuesta_id']][] = [
            'id' => (int)$p['id'], 'texto' => $p['texto'],
            'categoria_id' => (int)$p['categoria_id'], 'categoria' => $p['categoria'],
        ];
    }
    return $porEncuesta;
}

function opcionesDe(PDO $db, array $escalaIds) {
    if (!$escalaIds) return [];
    $stmt = $db->prepare("SELECT id, escala_id, valor, etiqueta FROM encuesta_escala_opciones WHERE escala_id IN (" . marcadores($escalaIds) . ") ORDER BY escala_id, valor");
    $stmt->execute(array_values($escalaIds));
    $porEscala = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $o) {
        $porEscala[(int)$o['escala_id']][] = ['id' => (int)$o['id'], 'valor' => (int)$o['valor'], 'etiqueta' => $o['etiqueta']];
    }
    return $porEscala;
}

function conPreguntas(PDO $db, array $encuestas) {
    $preguntas = preguntasDe($db, array_map('intval', array_column($encuestas, 'id')));
    $opciones = opcionesDe($db, array_values(array_unique(array_map('intval', array_column($encuestas, 'escala_id')))));
    return array_map(function ($e) use ($preguntas, $opciones) {
        return [
            'id' => (int)$e['id'],
            'clave' => $e['clave'],
            'nombre' => $e['nombre'],
            'descripcion' => $e['descripcion'] ?? null,
            'evento' => $e['evento'],
            'contexto_tipo' => $e['contexto_tipo'],
            'sujeto_tipo' => $e['sujeto_tipo'],
            'permiso' => $e['permiso'],
            'genera_pendientes' => (int)$e['genera_pendientes'] === 1,
            'preguntas' => $preguntas[(int)$e['id']] ?? [],
            'opciones' => $opciones[(int)$e['escala_id']] ?? [],
        ];
    }, $encuestas);
}

function respondidosEn(PDO $db, $encuestaId, $contextoId) {
    $stmt = $db->prepare("SELECT sujeto_id FROM encuesta_respuestas WHERE encuesta_id = ? AND contexto_id = ?");
    $stmt->execute([$encuestaId, $contextoId]);
    return array_flip(array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN)));
}


function opParaEvento(PDO $db, array $permisos) {
    $evento = trim((string)($_POST['evento'] ?? ''));
    $contextoId = entero($_POST['contexto_id'] ?? '');
    if ($evento === '' || !$contextoId) fallar(400, 'Faltan evento o contexto_id.');

    $resultado = [];
    foreach (conPreguntas($db, encuestasActivas($db, $evento)) as $encuesta) {
        $respondidos = respondidosEn($db, $encuesta['id'], $contextoId);
        $faltan = array_values(array_filter(contextoDe($encuesta)->sujetosDe($db, $contextoId), function ($s) use ($respondidos) {
            return !isset($respondidos[$s['id']]);
        }));
        if (!$faltan || !$encuesta['preguntas']) continue;
        $encuesta['puede_responder'] = isset($permisos[$encuesta['permiso']]);
        $encuesta['sujetos'] = $faltan;
        $resultado[] = $encuesta;
    }
    responder(['status' => 'success', 'encuestas' => $resultado]);
}

function opGuardar(PDO $db, array $permisos, $usuarioId) {
    $encuesta = encuestaPorId($db, entero($_POST['encuesta_id'] ?? ''));
    exigir($permisos, $encuesta['permiso'], "No tienes permiso para responder «{$encuesta['nombre']}».");

    $contextoId = entero($_POST['contexto_id'] ?? '');
    if (!$contextoId) fallar(400, 'Falta contexto_id.');

    $envios = json_decode((string)($_POST['envios'] ?? ''), true);
    if (!is_array($envios) || !$envios) fallar(400, 'No llegó ninguna respuesta.');

    $permitidos = [];
    foreach (contextoDe($encuesta)->sujetosDe($db, $contextoId) as $s) $permitidos[$s['id']] = true;

    $preguntas = preguntasDe($db, [(int)$encuesta['id']])[(int)$encuesta['id']] ?? [];
    if (!$preguntas) fallar(409, 'La encuesta no tiene preguntas activas.');
    $opcionesValidas = [];
    foreach (opcionesDe($db, [(int)$encuesta['escala_id']])[(int)$encuesta['escala_id']] ?? [] as $o) $opcionesValidas[$o['id']] = true;

    $filas = [];
    foreach ($envios as $envio) {
        $sujetoId = entero($envio['sujeto_id'] ?? '');
        if (!$sujetoId || !isset($permitidos[$sujetoId])) fallar(400, 'Uno de los calificados no pertenece a este registro.');
        $valores = is_array($envio['valores'] ?? null) ? $envio['valores'] : [];
        $limpios = [];
        foreach ($preguntas as $p) {
            $opcionId = entero($valores[$p['id']] ?? ($valores[(string)$p['id']] ?? ''));
            if (!$opcionId || !isset($opcionesValidas[$opcionId])) fallar(400, 'Faltan preguntas por contestar.');
            $limpios[$p['id']] = $opcionId;
        }
        $comentario = trim((string)($envio['comentario'] ?? ''));
        $filas[] = ['sujeto_id' => $sujetoId, 'valores' => $limpios, 'comentario' => $comentario === '' ? null : mb_substr($comentario, 0, 2000)];
    }

    $db->beginTransaction();
    try {
        $insResp = $db->prepare("INSERT INTO encuesta_respuestas (encuesta_id, contexto_id, sujeto_id, usuario_id, comentario, respondida_en) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())");
        $insValor = $db->prepare("INSERT INTO encuesta_respuesta_valores (respuesta_id, pregunta_id, opcion_id) VALUES (?, ?, ?)");
        $ids = [];
        foreach ($filas as $f) {
            $insResp->execute([(int)$encuesta['id'], $contextoId, $f['sujeto_id'], $usuarioId, $f['comentario']]);
            $respuestaId = (int)$db->lastInsertId();
            foreach ($f['valores'] as $preguntaId => $opcionId) $insValor->execute([$respuestaId, $preguntaId, $opcionId]);
            $ids[] = $respuestaId;
        }
        $db->commit();
    } catch (PDOException $e) {
        $db->rollBack();
        if ($e->getCode() === '23000') fallar(409, 'Esta encuesta ya se había respondido para ese conductor en este viaje.');
        throw $e;
    }
    responder(['status' => 'success', 'ids' => $ids]);
}

function opPendientes(PDO $db, array $permisos) {
    exigir($permisos, PERMISO_VER, 'No tienes permiso para ver las encuestas.');
    $filas = [];
    foreach (encuestasActivas($db) as $encuesta) {
        if ((int)$encuesta['genera_pendientes'] !== 1) continue;
        foreach (contextoDe($encuesta)->pendientes($db, $encuesta) as $f) {
            $filas[] = [
                'encuesta_id' => (int)$encuesta['id'],
                'encuesta' => $encuesta['nombre'],
                'evento' => $encuesta['evento'],
                'puede_responder' => isset($permisos[$encuesta['permiso']]),
                'contexto_id' => (int)$f['contexto_id'],
                'contexto' => $f['contexto'],
                'estatus' => $f['estatus'],
                'sujeto_id' => (int)$f['sujeto_id'],
                'sujeto' => trim((string)$f['sujeto']),
                'creado' => $f['creado'],
            ];
        }
    }
    responder(['status' => 'success', 'pendientes' => $filas]);
}

function opRespondidas(PDO $db, array $permisos) {
    exigir($permisos, PERMISO_VER, 'No tienes permiso para ver las encuestas.');
    $pagina = max(0, entero($_POST['pagina'] ?? 0) ?? 0);
    $porPagina = min(POR_PAGINA_MAXIMO, max(1, entero($_POST['por_pagina'] ?? 25) ?? 25));

    $where = [];
    $params = [];
    if ($id = entero($_POST['encuesta_id'] ?? '')) { $where[] = 'r.encuesta_id = ?'; $params[] = $id; }
    if ($id = entero($_POST['sujeto_id'] ?? ''))   { $where[] = 'r.sujeto_id = ?';   $params[] = $id; }
    $sqlWhere = $where ? 'WHERE ' . implode(' AND ', $where) : '';

    $total = $db->prepare("SELECT COUNT(*) FROM encuesta_respuestas r $sqlWhere");
    $total->execute($params);

    $stmt = $db->prepare("
        SELECT r.id, r.encuesta_id, e.nombre AS encuesta, e.contexto_tipo, e.sujeto_tipo,
               r.contexto_id, r.sujeto_id, r.comentario, r.respondida_en,
               uc.name AS respondio,
               ROUND(AVG(o.valor), 2) AS promedio
          FROM encuesta_respuestas r
          JOIN encuestas e ON e.id = r.encuesta_id
          JOIN encuesta_respuesta_valores v ON v.respuesta_id = r.id
          JOIN encuesta_escala_opciones o ON o.id = v.opcion_id
          LEFT JOIN Users_credentials uc ON uc.id = r.usuario_id
          $sqlWhere
         GROUP BY r.id
         ORDER BY r.respondida_en DESC, r.id DESC
         LIMIT $porPagina OFFSET " . ($pagina * $porPagina)
    );
    $stmt->execute($params);
    $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $contextoIds = [];
    $sujetoIds = [];
    foreach ($filas as $f) {
        $contextoIds[$f['contexto_tipo']][] = (int)$f['contexto_id'];
        $sujetoIds[$f['sujeto_tipo']][] = (int)$f['sujeto_id'];
    }
    $etiquetas = [];
    foreach ($contextoIds as $tipo => $ids) {
        $etiquetas[$tipo] = isset(contextos()[$tipo]) ? contextos()[$tipo]->etiquetas($db, array_unique($ids)) : [];
    }
    $nombres = [];
    foreach ($sujetoIds as $tipo => $ids) {
        $nombres[$tipo] = isset(sujetos()[$tipo]) ? sujetos()[$tipo]->nombres($db, array_unique($ids)) : [];
    }

    $salida = array_map(function ($f) use ($etiquetas, $nombres) {
        return [
            'id' => (int)$f['id'],
            'encuesta_id' => (int)$f['encuesta_id'],
            'encuesta' => $f['encuesta'],
            'contexto_id' => (int)$f['contexto_id'],
            'contexto' => $etiquetas[$f['contexto_tipo']][(int)$f['contexto_id']] ?? null,
            'sujeto_id' => (int)$f['sujeto_id'],
            'sujeto' => $nombres[$f['sujeto_tipo']][(int)$f['sujeto_id']] ?? null,
            'promedio' => (float)$f['promedio'],
            'comentario' => $f['comentario'],
            'respondio' => $f['respondio'],
            'respondida_en' => $f['respondida_en'],
        ];
    }, $filas);

    responder(['status' => 'success', 'total' => (int)$total->fetchColumn(), 'respuestas' => $salida]);
}

function opDetalle(PDO $db, array $permisos) {
    exigir($permisos, PERMISO_VER, 'No tienes permiso para ver las encuestas.');
    $id = entero($_POST['respuesta_id'] ?? '');
    if (!$id) fallar(400, 'Falta respuesta_id.');
    $stmt = $db->prepare("
        SELECT p.id AS pregunta_id, p.texto, c.nombre AS categoria, o.valor, o.etiqueta
          FROM encuesta_respuesta_valores v
          JOIN encuesta_preguntas p ON p.id = v.pregunta_id
          JOIN encuesta_categorias c ON c.id = p.categoria_id
          JOIN encuesta_escala_opciones o ON o.id = v.opcion_id
         WHERE v.respuesta_id = ?
         ORDER BY p.orden, p.id
    ");
    $stmt->execute([$id]);
    responder(['status' => 'success', 'valores' => array_map(function ($f) {
        return ['pregunta_id' => (int)$f['pregunta_id'], 'texto' => $f['texto'], 'categoria' => $f['categoria'], 'valor' => (int)$f['valor'], 'etiqueta' => $f['etiqueta']];
    }, $stmt->fetchAll(PDO::FETCH_ASSOC))]);
}

function opCalificaciones(PDO $db) {
    $sujetoTipo = trim((string)($_POST['sujeto_tipo'] ?? 'conductor'));
    $general = $db->prepare("
        SELECT r.sujeto_id, ROUND(AVG(o.valor), 2) AS promedio, COUNT(DISTINCT r.id) AS respuestas
          FROM encuesta_respuestas r
          JOIN encuestas e ON e.id = r.encuesta_id AND e.sujeto_tipo = ?
          JOIN encuesta_respuesta_valores v ON v.respuesta_id = r.id
          JOIN encuesta_escala_opciones o ON o.id = v.opcion_id
         GROUP BY r.sujeto_id
    ");
    $general->execute([$sujetoTipo]);

    $porCategoria = $db->prepare("
        SELECT r.sujeto_id, c.nombre AS categoria, ROUND(AVG(o.valor), 2) AS promedio
          FROM encuesta_respuestas r
          JOIN encuestas e ON e.id = r.encuesta_id AND e.sujeto_tipo = ?
          JOIN encuesta_respuesta_valores v ON v.respuesta_id = r.id
          JOIN encuesta_preguntas p ON p.id = v.pregunta_id
          JOIN encuesta_categorias c ON c.id = p.categoria_id
          JOIN encuesta_escala_opciones o ON o.id = v.opcion_id
         GROUP BY r.sujeto_id, c.id
         ORDER BY c.id
    ");
    $porCategoria->execute([$sujetoTipo]);
    $categorias = [];
    foreach ($porCategoria->fetchAll(PDO::FETCH_ASSOC) as $f) {
        $categorias[(int)$f['sujeto_id']][] = ['categoria' => $f['categoria'], 'promedio' => (float)$f['promedio']];
    }

    $filas = $general->fetchAll(PDO::FETCH_ASSOC);
    $nombres = isset(sujetos()[$sujetoTipo])
        ? sujetos()[$sujetoTipo]->nombres($db, array_map('intval', array_column($filas, 'sujeto_id')))
        : [];

    responder(['status' => 'success', 'calificaciones' => array_map(function ($f) use ($categorias, $nombres) {
        return [
            'sujeto_id' => (int)$f['sujeto_id'],
            'sujeto' => $nombres[(int)$f['sujeto_id']] ?? null,
            'promedio' => (float)$f['promedio'],
            'respuestas' => (int)$f['respuestas'],
            'categorias' => $categorias[(int)$f['sujeto_id']] ?? [],
        ];
    }, $filas)]);
}

function opCatalogo(PDO $db) {
    responder(['status' => 'success', 'encuestas' => conPreguntas($db, encuestasActivas($db))]);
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
        case 'paraEvento':     opParaEvento($db, $permisos); break;
        case 'guardar':
            if (!$usuarioId) fallar(401, 'No se sabe quién responde. Vuelve a iniciar sesión.');
            opGuardar($db, $permisos, $usuarioId);
            break;
        case 'pendientes':     opPendientes($db, $permisos); break;
        case 'respondidas':    opRespondidas($db, $permisos); break;
        case 'detalle':        opDetalle($db, $permisos); break;
        case 'calificaciones': opCalificaciones($db); break;
        case 'catalogo':       opCatalogo($db); break;
        default:               fallar(400, 'Operación no válida.');
    }
} catch (ErrorEncuesta $e) {
    http_response_code($e->codigo);
    responder(['status' => 'error', 'message' => $e->getMessage()]);
} catch (Throwable $e) {
    http_response_code(500);
    responder(['status' => 'error', 'message' => 'Error en encuestas: ' . $e->getMessage()]);
}
