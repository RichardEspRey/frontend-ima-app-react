-- 036 · Solicitudes para eliminar gastos (Administrador gastos)
--
-- Quien no puede eliminar un gasto pide que se elimine y escribe por qué (duplicado, mal
-- capturado…). Quien tiene el permiso nuevo `gastos_eliminar` (y los Admin) revisa las
-- solicitudes en la pestaña «Solicitudes» del Administrador gastos y las aprueba (elimina el
-- gasto con el mismo deleteExpense de siempre) o las rechaza con una nota.
--
-- Las fechas van en UTC (UTC_TIMESTAMP): MySQL corre en hora de Arizona y la app las pasa a
-- la de la oficina.
--
-- Subir junto con `solicitudes_gastos.php` (nuevo) y el `Notifications.php` que reconoce las
-- dos categorías de aviso. Cuatro envíos (phpMyAdmin de GoDaddy no tiene transacciones entre
-- envíos). No borra ni modifica nada.

-- ── Envío 1 · tabla ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS `gastos_solicitudes_eliminacion` (
  `id`             INT          NOT NULL AUTO_INCREMENT,
  `id_gasto`       INT          NOT NULL,
  `motivo`         VARCHAR(500) NOT NULL,
  `solicitado_por` INT          NOT NULL,
  `solicitado_en`  DATETIME     NOT NULL COMMENT 'UTC',
  `estado`         ENUM('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  `revisado_por`   INT          NULL DEFAULT NULL,
  `revisado_en`    DATETIME     NULL DEFAULT NULL COMMENT 'UTC',
  `nota_revision`  VARCHAR(500) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_solicitudes_estado` (`estado`, `solicitado_en`),
  KEY `idx_solicitudes_gasto` (`id_gasto`),
  KEY `idx_solicitudes_persona` (`solicitado_por`, `revisado_en`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comprobación: SHOW CREATE TABLE gastos_solicitudes_eliminacion;


-- ── Envío 2 · permiso ────────────────────────────────────────────────────────
--
-- Sale en el Gestor de accesos, en Gastos. Nace apagado: los Admin no lo necesitan (eliminan
-- siempre) y a nadie más se le prende hasta que se decida.

INSERT INTO `features` (`feature_key`, `name`, `description`, `module`, `plataform`, `active`)
VALUES (
  'gastos_eliminar',
  'Eliminar gastos y revisar solicitudes',
  'Elimina gastos del Administrador gastos y aprueba o rechaza las solicitudes de eliminación.',
  'Gastos',
  'Desktop',
  1
);

-- Comprobación: SELECT feature_id, feature_key, module FROM features WHERE feature_key = 'gastos_eliminar';  → 1 fila


-- ── Envío 3 · aviso «solicitud nueva» (opcional) ─────────────────────────────
--
-- Lo reciben los Admin y quien tenga `gastos_eliminar`. Se puede correr más de una vez.

INSERT IGNORE INTO `notif_suscriptores` (`categoria`, `user_id`)
SELECT 'gasto_eliminacion', uc.id
  FROM `Users_credentials` uc
 WHERE uc.type <> 'Driver' AND COALESCE(uc.active, 1) = 1
   AND (
        LOWER(uc.type) = 'admin'
        OR EXISTS (
            SELECT 1 FROM `user_feature_flags` uff
              JOIN `features` f ON f.feature_id = uff.feature_id
             WHERE uff.user_id = uc.id AND uff.enabled = 1 AND f.feature_key = 'gastos_eliminar'
           )
       );


-- ── Envío 4 · aviso «tu solicitud se resolvió» (opcional) ────────────────────
--
-- Lo reciben quienes entran al Administrador gastos; a cada quien solo le llegan sus propias
-- solicitudes. Se puede correr más de una vez.

INSERT IGNORE INTO `notif_suscriptores` (`categoria`, `user_id`)
SELECT 'gasto_eliminacion_resuelta', uc.id
  FROM `Users_credentials` uc
 WHERE uc.type <> 'Driver' AND COALESCE(uc.active, 1) = 1
   AND (
        LOWER(uc.type) = 'admin'
        OR EXISTS (
            SELECT 1 FROM `user_feature_flags` uff
              JOIN `features` f ON f.feature_id = uff.feature_id
             WHERE uff.user_id = uc.id AND uff.enabled = 1 AND f.feature_key = 'gastos_admin_general'
           )
       );

-- Comprobación: SELECT categoria, COUNT(*) FROM notif_suscriptores
--                WHERE categoria IN ('gasto_eliminacion', 'gasto_eliminacion_resuelta') GROUP BY categoria;
