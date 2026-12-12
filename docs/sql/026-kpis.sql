-- 026 · KPIs en Inicio y Gestor de KPIs
--
-- Cada persona ve en Inicio solo los KPIs que le asignen en el Gestor de KPIs. Cada KPI
-- se muestra por mes (últimos 12) contra una meta fija que se captura a mano, como la
-- capacidad del tanque en el Mapa.
--
--   kpis              · catálogo: módulo, nombre, unidad, decimales, sentido de la meta, meta
--                       y fecha base
--   kpi_suscriptores  · quién ve qué KPI en Inicio
--
-- sentido = 'minimo' → se cumple si el valor llega o pasa la meta (viajes)
-- sentido = 'tope'   → se cumple si el valor se queda en la meta o debajo (millas vacías)
-- base_fecha         → en qué mes cae un viaje: 'regreso' (trips.return_date) o 'salida'
--                      (la fecha de salida más temprana de sus etapas). NULL en un KPI que
--                      no se calcula sobre viajes: la pantalla no ofrece elegirla.
-- modulo             → agrupa los KPIs en el Gestor (Viajes, Diesel, Mantenimiento…)
--
-- Agregar un KPI: una fila en `kpis` y su función en CALCULOS de `kpis.php`. El front no
-- cambia: pinta lo que llegue con su unidad, decimales, sentido y módulo.
--
-- Se entrega en tres envíos (phpMyAdmin de GoDaddy no tiene transacciones entre envíos).
-- No toca ninguna tabla existente ni triggers de la bitácora.
-- Subir `kpis.php` después del envío 2.


-- ── Envío 1 · tablas ─────────────────────────────────────────────────────────

CREATE TABLE `kpis` (
  `clave`           VARCHAR(40)   NOT NULL,
  `modulo`          VARCHAR(40)   NOT NULL DEFAULT 'General',
  `nombre`          VARCHAR(100)  NOT NULL,
  `descripcion`     VARCHAR(255)  NOT NULL DEFAULT '',
  `unidad`          VARCHAR(20)   NOT NULL,
  `decimales`       TINYINT       NOT NULL DEFAULT 0,
  `sentido`         ENUM('minimo','tope') NOT NULL,
  `meta`            DECIMAL(12,2) DEFAULT NULL,
  `base_fecha`      ENUM('regreso','salida') DEFAULT NULL,
  `orden`           INT           NOT NULL DEFAULT 0,
  `activo`          TINYINT(1)    NOT NULL DEFAULT 1,
  `actualizado_por` INT           DEFAULT NULL,
  `actualizado_en`  TIMESTAMP     NULL DEFAULT NULL,
  PRIMARY KEY (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `kpi_suscriptores` (
  `kpi_clave`  VARCHAR(40) NOT NULL,
  `user_id`    INT         NOT NULL,
  `creado_por` INT         DEFAULT NULL,
  `creado_en`  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`kpi_clave`, `user_id`),
  KEY `idx_kpi_suscriptores_user` (`user_id`),
  CONSTRAINT `fk_kpi_suscriptores_kpi` FOREIGN KEY (`kpi_clave`) REFERENCES `kpis` (`clave`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comprobación: SHOW TABLES LIKE 'kpi%';  → kpi_suscriptores, kpis


-- ── Envío 2 · catálogo y permisos ────────────────────────────────────────────
--
-- Las metas nacen vacías: hasta que alguien con «Editar metas de KPIs» las capture, los
-- meses se ven sin rojo ni verde.
-- Los permisos nacen apagados para todos y se reparten en el Gestor de accesos.

INSERT INTO `kpis` (`clave`, `modulo`, `nombre`, `descripcion`, `unidad`, `sentido`, `meta`, `base_fecha`, `orden`) VALUES
  ('viajes_completados', 'Viajes', 'Viajes completados', 'Viajes en estatus Completed en el mes.', 'viajes', 'minimo', NULL, 'regreso', 1),
  ('millas_vacias', 'Viajes', 'Millas vacías', 'Suma de las millas prácticas de las etapas Empty Mileage de los viajes completados del mes.', 'millas', 'tope', NULL, 'regreso', 2);

INSERT INTO `features` (`feature_key`, `name`, `description`, `module`, `plataform`, `active`) VALUES
  ('kpis_gestor', 'Gestor de KPIs', 'Entra al Gestor de KPIs y decide qué KPIs ve cada persona en Inicio.', 'KPIs', 'Desktop', 1),
  ('kpis_metas', 'Editar metas de KPIs', 'Cambia la meta de cada KPI y la fecha con la que se cuenta el mes de un viaje.', 'KPIs', 'Desktop', 1);

-- Comprobación: SELECT clave, sentido, base_fecha FROM kpis;  → 2 filas
--               SELECT feature_key FROM features WHERE feature_key LIKE 'kpis_%';  → 2 filas


-- ── Envío 3 · carga inicial (opcional) ───────────────────────────────────────
--
-- Prende los dos permisos y los dos KPIs a los Admin activos. Se puede correr más de
-- una vez: no duplica ni pisa lo que se cambie después en los gestores.

INSERT IGNORE INTO `user_feature_flags` (`user_id`, `feature_id`, `enabled`)
SELECT uc.id, f.feature_id, 1
  FROM `Users_credentials` uc
  JOIN `features` f ON f.feature_key IN ('kpis_gestor', 'kpis_metas')
 WHERE LOWER(TRIM(uc.type)) = 'admin' AND COALESCE(uc.active, 1) = 1;

INSERT IGNORE INTO `kpi_suscriptores` (`kpi_clave`, `user_id`)
SELECT k.clave, uc.id
  FROM `kpis` k
  JOIN `Users_credentials` uc ON LOWER(TRIM(uc.type)) = 'admin' AND COALESCE(uc.active, 1) = 1;

-- Comprobación: SELECT kpi_clave, COUNT(*) FROM kpi_suscriptores GROUP BY kpi_clave;
