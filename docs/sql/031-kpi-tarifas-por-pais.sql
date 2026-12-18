-- 031 · «Ingresos por tarifa» separado por país del viaje
--
-- Desde el kpis.php del 2026-12-17 `ingresos_tarifa` suma solo las etapas de viajes US y el
-- KPI nuevo `ingresos_tarifa_mx` las de viajes MX (trips.country_code). Los dos se calculan
-- igual (cada etapa en el mes de su entrega o carga, ya entregadas) y se muestran en USD: las
-- tarifas MX se capturan en dólares (van de 400 a 900).
--
-- Subir junto con ese kpis.php. Si el SQL sube antes, el KPI MX no aparece hasta que suba el
-- PHP (el PHP ignora claves que no conoce). `kpis` no tiene triggers de la bitácora.
--
-- Tres envíos (phpMyAdmin de GoDaddy no tiene transacciones entre envíos). No borra nada.

-- ── Envío 1 · el KPI actual pasa a ser de EE. UU. ────────────────────────────

UPDATE `kpis`
   SET `nombre` = 'Ingresos por tarifa · EE. UU.',
       `descripcion` = 'Suma de la tarifa (rate) de las etapas que no son Empty Mileage de viajes de Estados Unidos, cada una en el mes de su fecha de entrega o de carga. Cuentan las etapas ya entregadas aunque el viaje siga abierto.'
 WHERE `clave` = 'ingresos_tarifa';

-- Comprobación: SELECT clave, nombre FROM kpis WHERE clave = 'ingresos_tarifa';  → 1 fila, nombre nuevo


-- ── Envío 2 · KPI nuevo de México ────────────────────────────────────────────
--
-- Toma la fecha base del de EE. UU. para que empiecen iguales; la meta empieza vacía.

INSERT INTO `kpis` (`clave`, `modulo`, `nombre`, `descripcion`, `unidad`, `decimales`, `sentido`, `meta`, `base_fecha`, `orden`)
SELECT 'ingresos_tarifa_mx', k.modulo, 'Ingresos por tarifa · México',
       'Suma de la tarifa (rate) de las etapas que no son Empty Mileage de viajes de México, en USD, cada una en el mes de su fecha de entrega o de carga. Cuentan las etapas ya entregadas aunque el viaje siga abierto.',
       'USD', 0, 'minimo', NULL, k.base_fecha, k.orden + 1
  FROM `kpis` k
 WHERE k.clave = 'ingresos_tarifa';

-- Comprobación: SELECT clave, nombre, unidad, base_fecha, orden FROM kpis ORDER BY orden;
--               → 4 filas; ingresos_tarifa_mx en USD justo después de ingresos_tarifa


-- ── Envío 3 · quién lo ve (opcional) ─────────────────────────────────────────
--
-- Se lo asigna a quienes hoy ven el de tarifas. Se puede correr más de una vez.

INSERT IGNORE INTO `kpi_suscriptores` (`kpi_clave`, `user_id`)
SELECT 'ingresos_tarifa_mx', s.user_id
  FROM `kpi_suscriptores` s
 WHERE s.kpi_clave = 'ingresos_tarifa';

-- Comprobación: SELECT kpi_clave, COUNT(*) FROM kpi_suscriptores GROUP BY kpi_clave;
--               → ingresos_tarifa_mx con el mismo número que ingresos_tarifa
