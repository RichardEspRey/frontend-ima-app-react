-- 038 · Campana: lo leído y lo quitado se guardan en la cuenta
--
-- Hasta hoy cada navegador llevaba su propia lista y la misma persona veía cantidades
-- distintas en cada uno. Una fila por persona y aviso. La usan `getEstadoAvisos` y `read_guardar_avisos` de `Notifications.php`.
--
-- Un solo envío. No toca ninguna tabla existente y se puede correr más de una vez.
-- `aviso_id` es el identificador que arma la app («sin-diesel-812», «comentario-4410») o el
-- número del BL. No lleva triggers de bitácora: marcar un aviso no es un cambio del negocio.
-- Para deshacer: DROP TABLE `avisos_estado`; la app sigue como antes, por navegador.

CREATE TABLE IF NOT EXISTS `avisos_estado` (
  `usuario_id`     INT          NOT NULL COMMENT 'Users_credentials.id',
  `aviso_id`       VARCHAR(190) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `leido`          TINYINT(1)   NOT NULL DEFAULT 0,
  `oculto`         TINYINT(1)   NOT NULL DEFAULT 0 COMMENT 'Quitado de la campana',
  `actualizado_en` DATETIME     NOT NULL COMMENT 'UTC',
  PRIMARY KEY (`usuario_id`, `aviso_id`),
  KEY `idx_avisos_estado_reciente` (`usuario_id`, `actualizado_en`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comprobación: SHOW CREATE TABLE avisos_estado;
