-- 039 · Qué órdenes de servicio nacieron de qué gasto
--
-- La orden puede nacer del gasto. La liga por concepto (`mtto_concepto_detalle`) se
-- pierde si al editar la orden se vuelven a escribir sus conceptos; esta es por orden.
-- Un gasto puede tener varias órdenes: hay tickets con piezas para dos camiones.
--
-- Un solo envío. No toca ninguna tabla existente y se puede correr más de una vez.
-- `clave_envio` identifica cada intento de guardar, para que un reintento después de un
-- corte no levante la orden dos veces.
-- Para deshacer: DROP TABLE `mtto_gasto_orden`; todo sigue funcionando como antes.

CREATE TABLE IF NOT EXISTS `mtto_gasto_orden` (
  `id_orden`    INT(11)     NOT NULL,
  `id_gasto`    INT(11)     NOT NULL,
  `clave_envio` VARCHAR(64) DEFAULT NULL,
  `creado_en`   TIMESTAMP   NOT NULL DEFAULT current_timestamp(),
  `creado_por`  INT(11)     DEFAULT NULL,
  PRIMARY KEY (`id_orden`, `id_gasto`),
  UNIQUE KEY `uk_mtto_gasto_orden_envio` (`clave_envio`),
  KEY `idx_mtto_gasto_orden_gasto` (`id_gasto`),
  CONSTRAINT `fk_mtto_gasto_orden` FOREIGN KEY (`id_orden`)
    REFERENCES `ordenes_servicio` (`id_orden`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

-- Comprobación: SHOW CREATE TABLE mtto_gasto_orden;
