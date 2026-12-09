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
// respondidas    · lista paginada de respuestas con su promedio, y si su viaje ya tiene
//                  todas las encuestas que pide la calificación (completa / faltan)
// detalle        · una respuesta, pregunta por pregunta
// calificaciones · calificación sobre 100 de cada sujeto (promedio de sus últimas N
//                  evaluaciones) y el promedio 1–5 de cada eje del radar
// perfil         · lo mismo para un sujeto, con sus N evaluaciones una por una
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
// Puntaje (SQL 025): cada pregunta vale `puntos`, cada opción da una `fraccion` de
// ellos, y al guardar se congelan en puntos_obtenidos / puntos_posibles. Una evaluación
// son todas las encuestas de un mismo modelo (calificacion_modelos) para un sujeto en un
// contexto —Antes + Después de un viaje— y vale obtenidos / posibles × base. Solo cuenta
// si están todas las encuestas activas del modelo (hoy Antes y Después, 20 puntos); si falta
// una queda «incompleta»: se lista en `perfil` pero no entra al rating ni al radar. La
// calificación es el promedio de las últimas `ventana` evaluaciones completas. Los ejes del radar
// son las categorías: el promedio 1–5 de cada una en esas mismas evaluaciones. En cada
// evaluación la categoría vale el promedio de sus respuestas en Antes y Después, y
// `desglose` dice qué se contestó en cada encuesta (Antes 1 · Después 5 → 3).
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


define('SQL_OBTENIDOS', 'COALESCE(v.puntos_obtenidos, p.puntos * o.fraccion)');
define('SQL_POSIBLES', 'COALESCE(v.puntos_posibles, p.puntos)');

function sobreBase($obtenidos, $posibles, $base) {
    return (float)$posibles > 0 ? round((float)$obtenidos / (float)$posibles * (float)$base, 1) : null;
}

class Calificador {
    private $db;
    private $modelo;
    private $requeridas = null;

    private function __construct(PDO $db, array $modelo) {
        $this->db = $db;
        $this->modelo = $modelo;
    }

    public static function para(PDO $db, $sujetoTipo) {
        $stmt = $db->prepare("SELECT id, clave, sujeto_tipo, contexto_tipo, base, ventana FROM calificacion_modelos WHERE sujeto_tipo = ? AND activo = 1 LIMIT 1");
        $stmt->execute([$sujetoTipo]);
        $modelo = $stmt->fetch(PDO::FETCH_ASSOC);
        return $modelo ? new self($db, $modelo) : null;
    }

    public function base() { return (float)$this->modelo['base']; }
    public function ventana() { return max(1, (int)$this->modelo['ventana']); }

    public function ejes() {
        $stmt = $this->db->prepare("
            SELECT DISTINCT c.id AS categoria_id, c.nombre AS categoria, c.orden
              FROM encuesta_categorias c
              JOIN encuesta_preguntas p ON p.categoria_id = c.id AND p.activa = 1
              JOIN encuestas e ON e.id = p.encuesta_id AND e.activa = 1 AND e.calificacion_id = ?
             ORDER BY c.orden, c.id
        ");
        $stmt->execute([(int)$this->modelo['id']]);
        return array_map(function ($f) {
            return ['categoria_id' => (int)$f['categoria_id'], 'categoria' => $f['categoria']];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function requeridas() {
        if ($this->requeridas === null) {
            $stmt = $this->db->prepare("SELECT nombre FROM encuestas WHERE activa = 1 AND calificacion_id = ? ORDER BY orden, id");
            $stmt->execute([(int)$this->modelo['id']]);
            $this->requeridas = $stmt->fetchAll(PDO::FETCH_COLUMN);
        }
        return $this->requeridas;
    }

    public function evaluacionesPorSujeto(array $sujetoIds = null) {
        $filtro = '';
        $params = [(int)$this->modelo['id']];
        if ($sujetoIds !== null) {
            if (!$sujetoIds) return [];
            $filtro = ' AND r.sujeto_id IN (' . marcadores($sujetoIds) . ')';
            $params = array_merge($params, array_map('intval', $sujetoIds));
        }
        $desde = "
              FROM encuesta_respuestas r
              JOIN encuestas e ON e.id = r.encuesta_id AND e.calificacion_id = ?
              JOIN encuesta_respuesta_valores v ON v.respuesta_id = r.id
              JOIN encuesta_preguntas p ON p.id = v.pregunta_id
              JOIN encuesta_escala_opciones o ON o.id = v.opcion_id
             WHERE 1 = 1 $filtro";

        $totales = $this->db->prepare("
            SELECT r.sujeto_id, r.contexto_id, MAX(r.respondida_en) AS fecha,
                   SUM(" . SQL_OBTENIDOS . ") AS obtenidos, SUM(" . SQL_POSIBLES . ") AS posibles,
                   GROUP_CONCAT(DISTINCT e.nombre ORDER BY e.nombre SEPARATOR '|') AS encuestas
            $desde
             GROUP BY r.sujeto_id, r.contexto_id
        ");
        $totales->execute($params);

        $porCategoria = $this->db->prepare("
            SELECT r.sujeto_id, r.contexto_id, p.categoria_id, e.nombre AS encuesta,
                   SUM(o.valor) AS suma, COUNT(*) AS cuantas,
                   GROUP_CONCAT(o.etiqueta ORDER BY p.orden, p.id SEPARATOR ', ') AS etiquetas
            $desde
             GROUP BY r.sujeto_id, r.contexto_id, p.categoria_id, e.id, e.nombre, e.orden
             ORDER BY e.orden, e.id
        ");
        $porCategoria->execute($params);
        $acumulado = [];
        foreach ($porCategoria->fetchAll(PDO::FETCH_ASSOC) as $f) {
            $sujeto = (int)$f['sujeto_id'];
            $contexto = (int)$f['contexto_id'];
            $categoria = (int)$f['categoria_id'];
            if (!isset($acumulado[$sujeto][$contexto][$categoria])) {
                $acumulado[$sujeto][$contexto][$categoria] = ['suma' => 0, 'cuantas' => 0, 'desglose' => []];
            }
            $a = &$acumulado[$sujeto][$contexto][$categoria];
            $a['suma'] += (float)$f['suma'];
            $a['cuantas'] += (int)$f['cuantas'];
            $a['desglose'][] = [
                'encuesta' => $f['encuesta'],
                'valor' => round((float)$f['suma'] / max(1, (int)$f['cuantas']), 2),
                'etiqueta' => $f['etiquetas'],
            ];
            unset($a);
        }
        $categorias = [];
        foreach ($acumulado as $sujeto => $porContexto) {
            foreach ($porContexto as $contexto => $porCat) {
                foreach ($porCat as $categoria => $a) {
                    $categorias[$sujeto][$contexto][] = [
                        'categoria_id' => $categoria,
                        'promedio' => round($a['suma'] / max(1, $a['cuantas']), 2),
                        'desglose' => $a['desglose'],
                    ];
                }
            }
        }

        $requeridas = $this->requeridas();
        $porSujeto = [];
        foreach ($totales->fetchAll(PDO::FETCH_ASSOC) as $f) {
            $sujeto = (int)$f['sujeto_id'];
            $contexto = (int)$f['contexto_id'];
            $encuestas = $f['encuestas'] === null ? [] : explode('|', $f['encuestas']);
            $faltan = array_values(array_diff($requeridas, $encuestas));
            $completa = !$faltan;
            $porSujeto[$sujeto][] = [
                'contexto_id' => $contexto,
                'fecha' => $f['fecha'],
                'obtenidos' => round((float)$f['obtenidos'], 2),
                'posibles' => round((float)$f['posibles'], 2),
                'completa' => $completa,
                'faltan' => $faltan,
                'calificacion' => $completa ? sobreBase($f['obtenidos'], $f['posibles'], $this->base()) : null,
                'encuestas' => $encuestas,
                'categorias' => $categorias[$sujeto][$contexto] ?? [],
            ];
        }

        $salida = [];
        foreach ($porSujeto as $sujeto => $lista) {
            usort($lista, function ($a, $b) {
                return [$b['fecha'], $b['contexto_id']] <=> [$a['fecha'], $a['contexto_id']];
            });
            $completas = array_values(array_filter($lista, function ($e) { return $e['completa']; }));
            $incompletas = array_values(array_filter($lista, function ($e) { return !$e['completa']; }));
            $salida[$sujeto] = [
                'completas' => array_slice($completas, 0, $this->ventana()),
                'incompletas' => array_slice($incompletas, 0, $this->ventana()),
            ];
        }
        return $salida;
    }

    public function resumir(array $evaluaciones, array $ejes) {
        $calificaciones = array_values(array_filter(array_column($evaluaciones, 'calificacion'), function ($c) { return $c !== null; }));
        $salidaEjes = [];
        foreach ($ejes as $eje) {
            $valores = [];
            foreach ($evaluaciones as $e) {
                foreach ($e['categorias'] as $c) {
                    if ($c['categoria_id'] !== $eje['categoria_id']) continue;
                    $valores[] = [
                        'contexto_id' => $e['contexto_id'],
                        'contexto' => $e['contexto'] ?? null,
                        'fecha' => $e['fecha'],
                        'promedio' => $c['promedio'],
                        'desglose' => $c['desglose'],
                    ];
                }
            }
            $promedios = array_column($valores, 'promedio');
            $salidaEjes[] = [
                'categoria_id' => $eje['categoria_id'],
                'categoria' => $eje['categoria'],
                'promedio' => $promedios ? round(array_sum($promedios) / count($promedios), 2) : null,
                'valores' => $valores,
            ];
        }
        return [
            'calificacion' => $calificaciones ? round(array_sum($calificaciones) / count($calificaciones), 1) : null,
            'ejes' => $salidaEjes,
        ];
    }

    public function nombres(array $ids) {
        $mapa = sujetos();
        return isset($mapa[$this->modelo['sujeto_tipo']]) ? $mapa[$this->modelo['sujeto_tipo']]->nombres($this->db, $ids) : [];
    }

    public function etiquetas(array $ids) {
        $mapa = contextos();
        return isset($mapa[$this->modelo['contexto_tipo']]) ? $mapa[$this->modelo['contexto_tipo']]->etiquetas($this->db, array_values(array_unique($ids))) : [];
    }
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
        SELECT p.id, p.encuesta_id, p.texto, p.puntos, p.orden, c.id AS categoria_id, c.nombre AS categoria
          FROM encuesta_preguntas p
          JOIN encuesta_categorias c ON c.id = p.categoria_id
         WHERE p.activa = 1 AND p.encuesta_id IN (" . marcadores($encuestaIds) . ")
         ORDER BY p.encuesta_id, p.orden, p.id
    ");
    $stmt->execute(array_values($encuestaIds));
    $porEncuesta = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $p) {
        $porEncuesta[(int)$p['encuesta_id']][] = [
            'id' => (int)$p['id'], 'texto' => $p['texto'], 'puntos' => (float)$p['puntos'],
            'categoria_id' => (int)$p['categoria_id'], 'categoria' => $p['categoria'],
        ];
    }
    return $porEncuesta;
}

function opcionesDe(PDO $db, array $escalaIds) {
    if (!$escalaIds) return [];
    $stmt = $db->prepare("SELECT id, escala_id, valor, etiqueta, fraccion FROM encuesta_escala_opciones WHERE escala_id IN (" . marcadores($escalaIds) . ") ORDER BY escala_id, valor");
    $stmt->execute(array_values($escalaIds));
    $porEscala = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $o) {
        $porEscala[(int)$o['escala_id']][] = ['id' => (int)$o['id'], 'valor' => (int)$o['valor'], 'etiqueta' => $o['etiqueta'], 'fraccion' => (float)$o['fraccion']];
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
    $fraccionDe = [];
    foreach (opcionesDe($db, [(int)$encuesta['escala_id']])[(int)$encuesta['escala_id']] ?? [] as $o) $fraccionDe[$o['id']] = $o['fraccion'];

    $filas = [];
    foreach ($envios as $envio) {
        $sujetoId = entero($envio['sujeto_id'] ?? '');
        if (!$sujetoId || !isset($permitidos[$sujetoId])) fallar(400, 'Uno de los calificados no pertenece a este registro.');
        $valores = is_array($envio['valores'] ?? null) ? $envio['valores'] : [];
        $limpios = [];
        foreach ($preguntas as $p) {
            $opcionId = entero($valores[$p['id']] ?? ($valores[(string)$p['id']] ?? ''));
            if (!$opcionId || !isset($fraccionDe[$opcionId])) fallar(400, 'Faltan preguntas por contestar.');
            $limpios[$p['id']] = [
                'opcion_id' => $opcionId,
                'obtenidos' => round($p['puntos'] * $fraccionDe[$opcionId], 4),
                'posibles' => $p['puntos'],
            ];
        }
        $comentario = trim((string)($envio['comentario'] ?? ''));
        $filas[] = ['sujeto_id' => $sujetoId, 'valores' => $limpios, 'comentario' => $comentario === '' ? null : mb_substr($comentario, 0, 2000)];
    }

    $db->beginTransaction();
    try {
        $insResp = $db->prepare("INSERT INTO encuesta_respuestas (encuesta_id, contexto_id, sujeto_id, usuario_id, comentario, respondida_en) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())");
        $insValor = $db->prepare("INSERT INTO encuesta_respuesta_valores (respuesta_id, pregunta_id, opcion_id, puntos_obtenidos, puntos_posibles) VALUES (?, ?, ?, ?, ?)");
        $ids = [];
        foreach ($filas as $f) {
            $insResp->execute([(int)$encuesta['id'], $contextoId, $f['sujeto_id'], $usuarioId, $f['comentario']]);
            $respuestaId = (int)$db->lastInsertId();
            foreach ($f['valores'] as $preguntaId => $v) {
                $insValor->execute([$respuestaId, $preguntaId, $v['opcion_id'], $v['obtenidos'], $v['posibles']]);
            }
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

function faltantesDeEvaluacion(PDO $db, array $filas) {
    $modelos = [];
    $sujetos = [];
    $contextos = [];
    foreach ($filas as $f) {
        if ($f['calificacion_id'] === null) continue;
        $modelos[] = (int)$f['calificacion_id'];
        $sujetos[] = (int)$f['sujeto_id'];
        $contextos[] = (int)$f['contexto_id'];
    }
    if (!$modelos) return [];
    $modelos = array_values(array_unique($modelos));
    $sujetos = array_values(array_unique($sujetos));
    $contextos = array_values(array_unique($contextos));

    $stmt = $db->prepare("SELECT calificacion_id, nombre FROM encuestas WHERE activa = 1 AND calificacion_id IN (" . marcadores($modelos) . ") ORDER BY orden, id");
    $stmt->execute($modelos);
    $requeridas = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $f) $requeridas[(int)$f['calificacion_id']][] = $f['nombre'];

    $stmt = $db->prepare("
        SELECT DISTINCT e.calificacion_id, r.sujeto_id, r.contexto_id, e.nombre
          FROM encuesta_respuestas r
          JOIN encuestas e ON e.id = r.encuesta_id
         WHERE e.calificacion_id IN (" . marcadores($modelos) . ")
           AND r.sujeto_id IN (" . marcadores($sujetos) . ")
           AND r.contexto_id IN (" . marcadores($contextos) . ")
    ");
    $stmt->execute(array_merge($modelos, $sujetos, $contextos));
    $contestadas = [];
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $f) {
        $contestadas[$f['calificacion_id'] . '|' . $f['sujeto_id'] . '|' . $f['contexto_id']][] = $f['nombre'];
    }

    $faltan = [];
    foreach ($filas as $f) {
        if ($f['calificacion_id'] === null) continue;
        $llave = $f['calificacion_id'] . '|' . $f['sujeto_id'] . '|' . $f['contexto_id'];
        $faltan[$llave] = array_values(array_diff($requeridas[(int)$f['calificacion_id']] ?? [], $contestadas[$llave] ?? []));
    }
    return $faltan;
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
        SELECT r.id, r.encuesta_id, e.nombre AS encuesta, e.contexto_tipo, e.sujeto_tipo, e.calificacion_id,
               r.contexto_id, r.sujeto_id, r.comentario, r.respondida_en,
               uc.name AS respondio,
               ROUND(AVG(o.valor), 2) AS promedio,
               SUM(" . SQL_OBTENIDOS . ") AS obtenidos,
               SUM(" . SQL_POSIBLES . ") AS posibles,
               COALESCE(MAX(m.base), 100) AS base
          FROM encuesta_respuestas r
          JOIN encuestas e ON e.id = r.encuesta_id
          LEFT JOIN calificacion_modelos m ON m.id = e.calificacion_id
          JOIN encuesta_respuesta_valores v ON v.respuesta_id = r.id
          JOIN encuesta_preguntas p ON p.id = v.pregunta_id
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

    $faltantes = faltantesDeEvaluacion($db, $filas);

    $salida = array_map(function ($f) use ($etiquetas, $nombres, $faltantes) {
        $llave = $f['calificacion_id'] . '|' . $f['sujeto_id'] . '|' . $f['contexto_id'];
        $faltan = $f['calificacion_id'] === null ? null : ($faltantes[$llave] ?? []);
        return [
            'id' => (int)$f['id'],
            'encuesta_id' => (int)$f['encuesta_id'],
            'encuesta' => $f['encuesta'],
            'contexto_id' => (int)$f['contexto_id'],
            'contexto' => $etiquetas[$f['contexto_tipo']][(int)$f['contexto_id']] ?? null,
            'sujeto_id' => (int)$f['sujeto_id'],
            'sujeto' => $nombres[$f['sujeto_tipo']][(int)$f['sujeto_id']] ?? null,
            'promedio' => (float)$f['promedio'],
            'calificacion' => sobreBase($f['obtenidos'], $f['posibles'], $f['base']),
            'obtenidos' => round((float)$f['obtenidos'], 2),
            'posibles' => round((float)$f['posibles'], 2),
            'completa' => $faltan === null ? null : !$faltan,
            'faltan' => $faltan ?? [],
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
        SELECT p.id AS pregunta_id, p.texto, c.nombre AS categoria, o.valor, o.etiqueta,
               " . SQL_OBTENIDOS . " AS obtenidos, " . SQL_POSIBLES . " AS posibles
          FROM encuesta_respuesta_valores v
          JOIN encuesta_preguntas p ON p.id = v.pregunta_id
          JOIN encuesta_categorias c ON c.id = p.categoria_id
          JOIN encuesta_escala_opciones o ON o.id = v.opcion_id
         WHERE v.respuesta_id = ?
         ORDER BY p.orden, p.id
    ");
    $stmt->execute([$id]);
    responder(['status' => 'success', 'valores' => array_map(function ($f) {
        return [
            'pregunta_id' => (int)$f['pregunta_id'], 'texto' => $f['texto'], 'categoria' => $f['categoria'],
            'valor' => (int)$f['valor'], 'etiqueta' => $f['etiqueta'],
            'obtenidos' => round((float)$f['obtenidos'], 2), 'posibles' => round((float)$f['posibles'], 2),
        ];
    }, $stmt->fetchAll(PDO::FETCH_ASSOC))]);
}

function opCalificaciones(PDO $db) {
    $calificador = Calificador::para($db, trim((string)($_POST['sujeto_tipo'] ?? 'conductor')));
    if (!$calificador) responder(['status' => 'success', 'base' => null, 'ventana' => null, 'ejes' => [], 'calificaciones' => []]);

    $porSujeto = $calificador->evaluacionesPorSujeto();
    $nombres = $calificador->nombres(array_keys($porSujeto));
    $ejes = $calificador->ejes();

    $salida = [];
    foreach ($porSujeto as $sujetoId => $grupos) {
        $evaluaciones = $grupos['completas'];
        if (!$evaluaciones) continue;
        $resumen = $calificador->resumir($evaluaciones, $ejes);
        $salida[] = [
            'sujeto_id' => $sujetoId,
            'sujeto' => $nombres[$sujetoId] ?? null,
            'calificacion' => $resumen['calificacion'],
            'evaluaciones' => count($evaluaciones),
            'ejes' => array_map(function ($e) {
                return ['categoria_id' => $e['categoria_id'], 'categoria' => $e['categoria'], 'promedio' => $e['promedio']];
            }, $resumen['ejes']),
        ];
    }

    responder([
        'status' => 'success',
        'base' => $calificador->base(),
        'ventana' => $calificador->ventana(),
        'ejes' => $ejes,
        'calificaciones' => $salida,
    ]);
}

function opPerfil(PDO $db) {
    $sujetoId = entero($_POST['sujeto_id'] ?? '');
    if (!$sujetoId) fallar(400, 'Falta sujeto_id.');
    $calificador = Calificador::para($db, trim((string)($_POST['sujeto_tipo'] ?? 'conductor')));
    if (!$calificador) fallar(404, 'No hay un modelo de calificación para ese tipo.');

    $grupos = $calificador->evaluacionesPorSujeto([$sujetoId])[$sujetoId] ?? ['completas' => [], 'incompletas' => []];
    $evaluaciones = $grupos['completas'];
    $incompletas = $grupos['incompletas'];
    $etiquetas = $calificador->etiquetas(array_merge(array_column($evaluaciones, 'contexto_id'), array_column($incompletas, 'contexto_id')));
    foreach ($evaluaciones as &$e) $e['contexto'] = $etiquetas[$e['contexto_id']] ?? null;
    unset($e);
    foreach ($incompletas as &$e) $e['contexto'] = $etiquetas[$e['contexto_id']] ?? null;
    unset($e);

    $resumen = $calificador->resumir($evaluaciones, $calificador->ejes());

    responder([
        'status' => 'success',
        'sujeto_id' => $sujetoId,
        'sujeto' => $calificador->nombres([$sujetoId])[$sujetoId] ?? null,
        'base' => $calificador->base(),
        'ventana' => $calificador->ventana(),
        'calificacion' => $resumen['calificacion'],
        'evaluaciones' => array_map(function ($e) {
            return [
                'contexto_id' => $e['contexto_id'],
                'contexto' => $e['contexto'],
                'fecha' => $e['fecha'],
                'calificacion' => $e['calificacion'],
                'obtenidos' => $e['obtenidos'],
                'posibles' => $e['posibles'],
                'encuestas' => $e['encuestas'],
                'categorias' => $e['categorias'],
            ];
        }, $evaluaciones),
        'incompletas' => array_map(function ($e) {
            return [
                'contexto_id' => $e['contexto_id'],
                'contexto' => $e['contexto'],
                'fecha' => $e['fecha'],
                'obtenidos' => $e['obtenidos'],
                'posibles' => $e['posibles'],
                'encuestas' => $e['encuestas'],
                'faltan' => $e['faltan'],
            ];
        }, $incompletas),
        'requeridas' => $calificador->requeridas(),
        'ejes' => $resumen['ejes'],
    ]);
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
        case 'perfil':         opPerfil($db); break;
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
