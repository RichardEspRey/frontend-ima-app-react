-- Encuestas · puntaje sobre 100 y radar por categoría
--
-- Pedido el 2026-12-07. Diseño en docs/refactor/13-ENCUESTAS.md, sección «Puntaje».
--
-- · Cada pregunta vale puntos (encuesta_preguntas.puntos). Hoy:
--     Antes del viaje   1, 2, 2, 3   (8 puntos)
--     Después del viaje 2, 3, 3, 4   (12 puntos)        → 20 puntos = 100
-- · Cada opción da una fracción de esos puntos (encuesta_escala_opciones.fraccion):
--     Muy malo 0 · Malo 0.25 · Regular 0.5 · Bien 0.75 · Muy bien 1
-- · Un modelo de calificación (calificacion_modelos) junta las encuestas que forman una
--   evaluación —hoy, Antes + Después de un mismo viaje y operador—, dice sobre cuánto
--   se califica (base 100) y cuántas evaluaciones recientes se promedian (ventana 10).
-- · Al guardar, cada respuesta congela sus puntos (puntos_obtenidos / puntos_posibles):
--   si mañana cambia el valor de una pregunta, lo ya contestado no se mueve.
-- · Los ejes del radar son las categorías, en encuesta_categorias.orden. Una categoría
--   nueva con preguntas es un eje nuevo.
--
-- ORDEN: correr los 4 envíos ANTES de subir el encuestas.php nuevo (el PHP lee estas
-- columnas). Ninguna de estas tablas tiene triggers de bitácora. Ningún envío borra datos.


-- ── Envío 1 · modelo de calificación ──────────────────────────────────────────

CREATE TABLE `calificacion_modelos` (
  `id`            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `clave`         VARCHAR(60)   NOT NULL,
  `nombre`        VARCHAR(120)  NOT NULL,
  `sujeto_tipo`   VARCHAR(30)   NOT NULL COMMENT 'A quién califica: conductor',
  `contexto_tipo` VARCHAR(30)   NOT NULL COMMENT 'Qué es una evaluación: un viaje',
  `base`          DECIMAL(6,2)  NOT NULL DEFAULT 100.00 COMMENT 'Calificación máxima',
  `ventana`       SMALLINT      NOT NULL DEFAULT 10 COMMENT 'Evaluaciones recientes que se promedian',
  `activo`        TINYINT(1)    NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_calificacion_clave` (`clave`),
  UNIQUE KEY `uk_calificacion_tipos` (`sujeto_tipo`, `contexto_tipo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── Envío 2 · columnas nuevas ─────────────────────────────────────────────────

ALTER TABLE `encuestas`
  ADD COLUMN `calificacion_id` INT UNSIGNED DEFAULT NULL COMMENT 'Modelo al que suma; NULL = no cuenta para la calificación' AFTER `escala_id`;

ALTER TABLE `encuestas`
  ADD CONSTRAINT `fk_encuesta_calificacion` FOREIGN KEY (`calificacion_id`) REFERENCES `calificacion_modelos` (`id`);

ALTER TABLE `encuesta_preguntas`
  ADD COLUMN `puntos` DECIMAL(6,2) NOT NULL DEFAULT 1.00 COMMENT 'Lo que vale la pregunta con la mejor respuesta' AFTER `texto`;

ALTER TABLE `encuesta_escala_opciones`
  ADD COLUMN `fraccion` DECIMAL(5,4) NOT NULL DEFAULT 0.0000 COMMENT 'Parte de los puntos de la pregunta que da esta opción (0 a 1)' AFTER `etiqueta`;

ALTER TABLE `encuesta_categorias`
  ADD COLUMN `orden` SMALLINT NOT NULL DEFAULT 0 COMMENT 'Posición del eje en el radar' AFTER `nombre`;

ALTER TABLE `encuesta_respuesta_valores`
  ADD COLUMN `puntos_obtenidos` DECIMAL(8,4) DEFAULT NULL COMMENT 'Congelado al guardar',
  ADD COLUMN `puntos_posibles`  DECIMAL(8,4) DEFAULT NULL COMMENT 'Congelado al guardar';

-- Comprobación: SHOW COLUMNS FROM encuesta_preguntas LIKE 'puntos';  → 1 fila.


-- ── Envío 3 · valores de hoy ──────────────────────────────────────────────────

INSERT INTO `calificacion_modelos` (`clave`, `nombre`, `sujeto_tipo`, `contexto_tipo`, `base`, `ventana`)
VALUES ('operador_viaje', 'Calificación del operador por viaje', 'conductor', 'viaje', 100, 10);

UPDATE `encuestas` e
  JOIN `calificacion_modelos` m ON m.clave = 'operador_viaje'
   SET e.calificacion_id = m.id
 WHERE e.clave IN ('viaje_antes', 'viaje_despues');

UPDATE `encuesta_preguntas` p
  JOIN `encuestas` e ON e.id = p.encuesta_id
  JOIN (SELECT 'viaje_antes' AS encuesta, 1 AS orden, 1 AS puntos
        UNION ALL SELECT 'viaje_antes', 2, 2
        UNION ALL SELECT 'viaje_antes', 3, 2
        UNION ALL SELECT 'viaje_antes', 4, 3
        UNION ALL SELECT 'viaje_despues', 1, 2
        UNION ALL SELECT 'viaje_despues', 2, 3
        UNION ALL SELECT 'viaje_despues', 3, 3
        UNION ALL SELECT 'viaje_despues', 4, 4) v
    ON v.encuesta = e.clave AND v.orden = p.orden
   SET p.puntos = v.puntos
 WHERE p.activa = 1;

UPDATE `encuesta_escala_opciones` o
  JOIN `encuesta_escalas` s ON s.id = o.escala_id AND s.clave = 'cinco_niveles'
   SET o.fraccion = (o.valor - 1) / 4;

UPDATE `encuesta_categorias`
   SET `orden` = CASE `clave`
                   WHEN 'puntualidad'     THEN 1
                   WHEN 'actitud_respeto' THEN 2
                   WHEN 'responsabilidad' THEN 3
                   WHEN 'desempeno'       THEN 4
                   ELSE `orden`
                 END;

-- Comprobación:
-- SELECT e.clave, p.orden, p.puntos FROM encuesta_preguntas p JOIN encuestas e ON e.id = p.encuesta_id
--  WHERE p.activa = 1 ORDER BY e.clave DESC, p.orden;           → 1 2 2 3 / 2 3 3 4
-- SELECT SUM(p.puntos) FROM encuesta_preguntas p WHERE p.activa = 1;   → 20.00
-- SELECT valor, etiqueta, fraccion FROM encuesta_escala_opciones ORDER BY valor;
--                                                                → 0, .25, .5, .75, 1


-- ── Envío 4 · congelar lo que ya estuviera contestado ─────────────────────────
-- Al 2026-12-07 no había respuestas; se deja por si alguien contestó antes de subir
-- esto. Se puede correr más de una vez: solo llena las filas vacías.

UPDATE `encuesta_respuesta_valores` v
  JOIN `encuesta_preguntas` p       ON p.id = v.pregunta_id
  JOIN `encuesta_escala_opciones` o ON o.id = v.opcion_id
   SET v.puntos_posibles  = p.puntos,
       v.puntos_obtenidos = p.puntos * o.fraccion
 WHERE v.puntos_posibles IS NULL;
