-- 040 · Campana: los avisos se calculan una vez en el servidor
--
-- Hasta hoy cada computadora arma sus avisos. `avisos_generar.php` (tarea programada) los
-- deja en `avisos` y la app solo los lee con `getMisAvisos` de `Notifications.php`.
--
-- Un solo envío. No toca ninguna tabla existente y se puede correr más de una vez.
-- `clave` es el mismo identificador que ya usa la app, así que lo leído se conserva.
-- No llevan triggers de bitácora: son avisos, no cambios del negocio.
-- Para deshacer: quitar la tarea programada. A los 20 minutos la app vuelve a calcularlos.

CREATE TABLE IF NOT EXISTS `avisos` (
  `clave`           VARCHAR(190)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `fuente`          VARCHAR(40)   NOT NULL COMMENT 'De qué consulta salió: diesel, safety, despacho…',
  `categoria`       VARCHAR(40)   CHARACTER SET latin1 COLLATE latin1_swedish_ci NOT NULL COMMENT 'La de notif_suscriptores',
  `tipo`            VARCHAR(40)   NOT NULL,
  `titulo`          VARCHAR(255)  NOT NULL,
  `subtitulo`       VARCHAR(255)  NOT NULL DEFAULT '',
  `detalle`         VARCHAR(1000) NOT NULL DEFAULT '',
  `destino`         VARCHAR(255)  NOT NULL COMMENT 'JSON: a dónde lleva en la app',
  `fecha`           DATETIME      NULL COMMENT 'La que se muestra, en hora de la oficina',
  `solo_usuario`    INT           NULL COMMENT 'Si es para una sola persona',
  `excepto_usuario` INT           NULL COMMENT 'Quien lo provocó, que no lo recibe',
  `vigente`         TINYINT(1)    NOT NULL DEFAULT 1,
  `creado_en`       DATETIME      NOT NULL COMMENT 'UTC',
  `actualizado_en`  DATETIME      NOT NULL COMMENT 'UTC',
  PRIMARY KEY (`clave`),
  KEY `idx_avisos_reparto` (`categoria`, `vigente`, `fecha`),
  KEY `idx_avisos_fuente` (`fuente`, `vigente`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `avisos_fuentes` (
  `fuente`     VARCHAR(40)  NOT NULL,
  `corte`      VARCHAR(20)  NULL COMMENT 'Último día calculado, en las que son diarias',
  `base`       MEDIUMTEXT   NULL COMMENT 'Documentos ya conocidos de cada viaje en despacho',
  `intento_en` DATETIME     NOT NULL COMMENT 'UTC',
  `ok_en`      DATETIME     NULL COMMENT 'UTC, última vez que salió bien',
  `error`      VARCHAR(255) NULL,
  PRIMARY KEY (`fuente`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comprobación, ya con la tarea programada corriendo (todas con ok_en reciente y error NULL):
-- SELECT fuente, corte, ok_en, UTC_TIMESTAMP() AS ahora, error FROM avisos_fuentes;
