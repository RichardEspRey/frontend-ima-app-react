-- Encuestas · calificación de conductores por viaje (y base para encuestas futuras)
--
-- Diseño en docs/refactor/13-ENCUESTAS.md. Resumen:
--
--   encuesta_escalas ─┬─ encuesta_escala_opciones      (Muy malo … Muy bien, valores 1–5)
--                     │
--   encuestas ────────┴─ encuesta_preguntas ── encuesta_categorias
--        │                       │
--   encuesta_respuestas ── encuesta_respuesta_valores
--
-- · Una encuesta dice QUÉ se califica (sujeto_tipo: conductor), DÓNDE (contexto_tipo:
--   viaje), CUÁNDO se pide (evento: viaje.salida / viaje.almost_over) y QUIÉN la
--   responde (permiso: una fila de `features`, se reparte en el Gestor de accesos).
-- · Una respuesta es una encuesta llenada para un sujeto en un contexto: un conductor
--   en un viaje. Solo puede haber una por (encuesta, contexto, sujeto).
-- · contexto_id / sujeto_id no tienen llave foránea a `trips` ni a `drivers` a
--   propósito: esas tablas se borran desde la app (delete_trip) y una llave lo
--   impediría. El PHP valida que el conductor sí pertenezca al viaje.
-- · Las preguntas no se editan: se desactivan (activa = 0) y se agrega otra, para que
--   las respuestas viejas sigan apuntando al texto que la gente contestó.
--
-- Son CUATRO envíos. En phpMyAdmin de GoDaddy no hay transacciones entre envíos:
-- mandar cada uno por separado y revisar el resultado antes del siguiente. Ninguno
-- borra ni modifica datos existentes.


-- ── Envío 1 · tablas ─────────────────────────────────────────────────────────

CREATE TABLE `encuesta_escalas` (
  `id`     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `clave`  VARCHAR(40)  NOT NULL,
  `nombre` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_escala_clave` (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `encuesta_escala_opciones` (
  `id`        INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `escala_id` INT UNSIGNED     NOT NULL,
  `valor`     TINYINT UNSIGNED NOT NULL,
  `etiqueta`  VARCHAR(40)      NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_opcion_valor` (`escala_id`, `valor`),
  CONSTRAINT `fk_opcion_escala` FOREIGN KEY (`escala_id`) REFERENCES `encuesta_escalas` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `encuesta_categorias` (
  `id`     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `clave`  VARCHAR(40)  NOT NULL,
  `nombre` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_categoria_clave` (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `encuestas` (
  `id`            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `clave`         VARCHAR(60)      NOT NULL,
  `nombre`        VARCHAR(120)     NOT NULL,
  `descripcion`   VARCHAR(255)     DEFAULT NULL,
  `evento`        VARCHAR(60)      NOT NULL COMMENT 'Acción que la pide, p. ej. viaje.salida',
  `contexto_tipo` VARCHAR(30)      NOT NULL COMMENT 'Sobre qué se responde: viaje',
  `sujeto_tipo`   VARCHAR(30)      NOT NULL COMMENT 'A quién se califica: conductor',
  `escala_id`     INT UNSIGNED     NOT NULL,
  `permiso`       VARCHAR(100)     NOT NULL COMMENT 'features.feature_key de quien puede responderla',
  `aplica_desde`  DATE             NOT NULL COMMENT 'Los contextos creados antes no cuentan como pendientes',
  `orden`         SMALLINT         NOT NULL DEFAULT 0,
  `activa`        TINYINT(1)       NOT NULL DEFAULT 1,
  `creada_en`     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_encuesta_clave` (`clave`),
  KEY `idx_encuesta_evento` (`evento`, `activa`),
  CONSTRAINT `fk_encuesta_escala` FOREIGN KEY (`escala_id`) REFERENCES `encuesta_escalas` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `encuesta_preguntas` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `encuesta_id`  INT UNSIGNED NOT NULL,
  `categoria_id` INT UNSIGNED NOT NULL,
  `texto`        VARCHAR(255) NOT NULL,
  `orden`        SMALLINT     NOT NULL DEFAULT 0,
  `activa`       TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `idx_pregunta_encuesta` (`encuesta_id`, `activa`, `orden`),
  CONSTRAINT `fk_pregunta_encuesta`  FOREIGN KEY (`encuesta_id`)  REFERENCES `encuestas` (`id`),
  CONSTRAINT `fk_pregunta_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `encuesta_categorias` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `encuesta_respuestas` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `encuesta_id`   INT UNSIGNED NOT NULL,
  `contexto_id`   INT          NOT NULL COMMENT 'trips.trip_id cuando contexto_tipo = viaje',
  `sujeto_id`     INT          NOT NULL COMMENT 'drivers.driver_id cuando sujeto_tipo = conductor',
  `usuario_id`    INT          NOT NULL COMMENT 'Users_credentials.id de quien respondió',
  `comentario`    TEXT         DEFAULT NULL,
  `respondida_en` DATETIME     NOT NULL COMMENT 'UTC',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_respuesta_unica` (`encuesta_id`, `contexto_id`, `sujeto_id`),
  KEY `idx_respuesta_sujeto` (`sujeto_id`),
  KEY `idx_respuesta_contexto` (`contexto_id`),
  KEY `idx_respuesta_fecha` (`respondida_en`),
  CONSTRAINT `fk_respuesta_encuesta` FOREIGN KEY (`encuesta_id`) REFERENCES `encuestas` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `encuesta_respuesta_valores` (
  `respuesta_id` INT UNSIGNED NOT NULL,
  `pregunta_id`  INT UNSIGNED NOT NULL,
  `opcion_id`    INT UNSIGNED NOT NULL,
  PRIMARY KEY (`respuesta_id`, `pregunta_id`),
  KEY `idx_valor_pregunta` (`pregunta_id`),
  CONSTRAINT `fk_valor_respuesta` FOREIGN KEY (`respuesta_id`) REFERENCES `encuesta_respuestas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_valor_pregunta`  FOREIGN KEY (`pregunta_id`)  REFERENCES `encuesta_preguntas` (`id`),
  CONSTRAINT `fk_valor_opcion`    FOREIGN KEY (`opcion_id`)    REFERENCES `encuesta_escala_opciones` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comprobación: SHOW TABLES LIKE 'encuesta%';  → 7 tablas.


-- ── Envío 2 · catálogo: escala, categorías, las dos encuestas y sus preguntas ──
--
-- aplica_desde = hoy: los viajes creados antes no aparecen como pendientes (si no,
-- la pantalla abriría con cientos de viajes viejos). Aun así, si alguien da salida o
-- marca Almost Over a un viaje viejo desde el escritorio, la encuesta sí se le abre.

INSERT INTO `encuesta_escalas` (`clave`, `nombre`) VALUES ('cinco_niveles', 'Muy malo a Muy bien');

INSERT INTO `encuesta_escala_opciones` (`escala_id`, `valor`, `etiqueta`)
SELECT e.id, o.valor, o.etiqueta
  FROM `encuesta_escalas` e
  JOIN (SELECT 1 AS valor, 'Muy malo' AS etiqueta
        UNION ALL SELECT 2, 'Malo'
        UNION ALL SELECT 3, 'Regular'
        UNION ALL SELECT 4, 'Bien'
        UNION ALL SELECT 5, 'Muy bien') o
 WHERE e.clave = 'cinco_niveles';

INSERT INTO `encuesta_categorias` (`clave`, `nombre`) VALUES
  ('puntualidad',      'Puntualidad'),
  ('actitud_respeto',  'Actitud y respeto'),
  ('responsabilidad',  'Responsabilidad'),
  ('desempeno',        'Desempeño');

INSERT INTO `encuestas`
  (`clave`, `nombre`, `descripcion`, `evento`, `contexto_tipo`, `sujeto_tipo`, `escala_id`, `permiso`, `aplica_desde`, `orden`)
SELECT 'viaje_antes', 'Antes del viaje', 'Se pide al dar salida a un viaje (Despacho → En ruta).',
       'viaje.salida', 'viaje', 'conductor', e.id, 'encuesta_viaje_antes_responder', CURDATE(), 1
  FROM `encuesta_escalas` e WHERE e.clave = 'cinco_niveles'
UNION ALL
SELECT 'viaje_despues', 'Después del viaje', 'Se pide al marcar un viaje como Almost Over.',
       'viaje.almost_over', 'viaje', 'conductor', e.id, 'encuesta_viaje_despues_responder', CURDATE(), 2
  FROM `encuesta_escalas` e WHERE e.clave = 'cinco_niveles';

INSERT INTO `encuesta_preguntas` (`encuesta_id`, `categoria_id`, `texto`, `orden`)
SELECT en.id, c.id, p.texto, p.orden
  FROM (SELECT 'viaje_antes' AS encuesta, 'puntualidad' AS categoria, 1 AS orden,
               '¿El operador se presentó puntualmente para iniciar su viaje?' AS texto
        UNION ALL SELECT 'viaje_antes', 'actitud_respeto', 2,
               '¿El operador mostró una actitud positiva y un trato respetuoso hacia el personal?'
        UNION ALL SELECT 'viaje_antes', 'responsabilidad', 3,
               '¿Cumplió correctamente con la inspección previa de la unidad y los procedimientos establecidos?'
        UNION ALL SELECT 'viaje_antes', 'desempeno', 4,
               '¿Realizó adecuadamente las actividades necesarias para iniciar su viaje?'
        UNION ALL SELECT 'viaje_despues', 'puntualidad', 1,
               '¿Cumplió con los tiempos establecidos para el viaje y la entrega?'
        UNION ALL SELECT 'viaje_despues', 'actitud_respeto', 2,
               '¿Mantuvo una actitud profesional y un trato respetuoso durante el servicio?'
        UNION ALL SELECT 'viaje_despues', 'responsabilidad', 3,
               '¿Cuidó la unidad, cumplió los procedimientos y reportó oportunamente cualquier incidencia?'
        UNION ALL SELECT 'viaje_despues', 'desempeno', 4,
               '¿Realizó su recorrido de manera eficiente, segura y conforme a las indicaciones de la empresa?') p
  JOIN `encuestas` en ON en.clave = p.encuesta
  JOIN `encuesta_categorias` c ON c.clave = p.categoria;

-- Comprobación: SELECT e.clave, COUNT(p.id) FROM encuestas e JOIN encuesta_preguntas p ON p.encuesta_id = e.id GROUP BY e.clave;
--               → viaje_antes 4, viaje_despues 4.


-- ── Envío 3 · permisos ───────────────────────────────────────────────────────
--
-- Nacen apagados para todos (features.php los lista aunque no haya fila en
-- user_feature_flags). Se reparten en el Gestor de accesos, grupo «Encuestas».
-- Ser Admin no basta: solo responde quien tenga el switch prendido.

INSERT INTO `features` (`feature_key`, `name`, `description`, `module`, `plataform`, `active`) VALUES
  ('encuestas_ver', 'Encuestas', 'Entra a la pantalla de Encuestas: pendientes, respondidas y calificación por conductor.', 'Viajes', 'Desktop', 1),
  ('encuesta_viaje_antes_responder', 'Responder encuesta Antes del viaje', 'Al dar salida a un viaje se le abre la encuesta para calificar al operador.', 'Viajes', 'Desktop', 1),
  ('encuesta_viaje_despues_responder', 'Responder encuesta Después del viaje', 'Al marcar Almost Over se le abre la encuesta para calificar al operador.', 'Viajes', 'Desktop', 1);


-- ── Envío 4 · carga inicial (recomendado) ────────────────────────────────────
--
-- a) Antes del viaje: a quien hoy ve la pestaña Despacho (es quien da salida).
-- b) Después del viaje y la pantalla de Encuestas: a Angélica.
--    Antes de correr b), comprobar que la consulta encuentra a una sola persona:
--      SELECT id, user, name FROM Users_credentials WHERE name LIKE 'Ang%lica%' AND COALESCE(active, 1) = 1;
-- Se puede correr más de una vez: no duplica ni pisa cambios hechos después en el Gestor.

INSERT IGNORE INTO `user_feature_flags` (`user_id`, `feature_id`, `enabled`)
SELECT uff.user_id, nuevo.feature_id, 1
  FROM `user_feature_flags` uff
  JOIN `features` despacho ON despacho.feature_id = uff.feature_id AND despacho.feature_key = 'viajes_tab_despacho'
  JOIN `features` nuevo    ON nuevo.feature_key = 'encuesta_viaje_antes_responder'
 WHERE uff.enabled = 1;

INSERT IGNORE INTO `user_feature_flags` (`user_id`, `feature_id`, `enabled`)
SELECT uc.id, f.feature_id, 1
  FROM `Users_credentials` uc
  JOIN `features` f ON f.feature_key IN ('encuesta_viaje_despues_responder', 'encuestas_ver')
 WHERE uc.name LIKE 'Ang%lica%'
   AND COALESCE(uc.active, 1) = 1;
