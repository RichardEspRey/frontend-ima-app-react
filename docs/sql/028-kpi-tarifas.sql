-- 028 · KPI «Ingresos por tarifa»
--
-- Suma por mes la tarifa (trip_stages.rate_tarifa) de las etapas que no son Empty Mileage
-- de los viajes completados. Como los otros KPIs de viajes, el mes sale de la fecha de
-- regreso y se puede cambiar a la de salida en el Gestor de KPIs.
--
-- La tarifa se toma tal cual, en dólares: al 2026-12-15 las etapas de viajes MX van de
-- 600 a 900, no son pesos.
--
-- Subir junto con el `kpis.php` que trae `calculoTarifas`. Si el SQL sube antes que el PHP,
-- el KPI no aparece hasta que suba el PHP (el PHP ignora claves que no conoce).
--
-- Se entrega en dos envíos (phpMyAdmin de GoDaddy no tiene transacciones entre envíos).

-- ── Envío 1 · catálogo ───────────────────────────────────────────────────────

INSERT INTO `kpis` (`clave`, `modulo`, `nombre`, `descripcion`, `unidad`, `decimales`, `sentido`, `meta`, `base_fecha`, `orden`) VALUES
  ('ingresos_tarifa', 'Viajes', 'Ingresos por tarifa',
   'Suma de la tarifa (rate) de las etapas que no son Empty Mileage de los viajes completados del mes.',
   'USD', 0, 'minimo', NULL, 'regreso', 3);

-- Comprobación: SELECT clave, unidad, sentido, base_fecha FROM kpis WHERE clave = 'ingresos_tarifa';  → 1 fila


-- ── Envío 2 · quién lo ve (opcional) ─────────────────────────────────────────
--
-- Se lo asigna a quienes hoy ven «Viajes completados». Se puede correr más de una vez.

INSERT IGNORE INTO `kpi_suscriptores` (`kpi_clave`, `user_id`)
SELECT 'ingresos_tarifa', s.user_id
  FROM `kpi_suscriptores` s
 WHERE s.kpi_clave = 'viajes_completados';

-- Comprobación: SELECT kpi_clave, COUNT(*) FROM kpi_suscriptores GROUP BY kpi_clave;
