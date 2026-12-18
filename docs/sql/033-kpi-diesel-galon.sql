-- 033 · KPI «Precio del diesel por galón»
--
-- Precio ponderado por mes: lo que cobró Fleet One entre los galones de esas mismas cargas
-- (SUM(fleetone) / SUM(galones)), por mes de `diesel.fecha`. Es la misma cuenta que la gráfica
-- «Precio del diesel por galón» de Reports; el KPI no redondea. Solo entran las cargas con
-- Fleet One capturado; las que faltan se avisan en la tarjeta («N cargas sin Fleet One»).
--
-- Menos es mejor: la meta, si se pone, es un tope. No depende de viajes, así que
-- `base_fecha` va en NULL y el Gestor no muestra el selector de fecha.
--
-- Subir junto con el `kpis.php` que trae `calculoDieselGalon`. Si el SQL sube antes que el
-- PHP, el KPI no aparece hasta que suba el PHP (el PHP ignora claves que no conoce).
-- `kpis` no tiene triggers de la bitácora.
--
-- Dos envíos (phpMyAdmin de GoDaddy no tiene transacciones entre envíos). No borra nada.

-- ── Envío 1 · catálogo ───────────────────────────────────────────────────────

INSERT INTO `kpis` (`clave`, `modulo`, `nombre`, `descripcion`, `unidad`, `decimales`, `sentido`, `meta`, `base_fecha`, `orden`) VALUES
  ('diesel_galon', 'Diesel', 'Precio del diesel por galón',
   'Precio ponderado del mes: lo que cobró Fleet One entre los galones de esas cargas. Es el mismo cálculo que la gráfica de Reports. Las cargas sin Fleet One no entran.',
   'USD/gal', 2, 'tope', NULL, NULL, 1);

-- Comprobación: SELECT clave, modulo, unidad, decimales, sentido, base_fecha FROM kpis WHERE clave = 'diesel_galon';
--               → 1 fila: Diesel, USD/gal, 2, tope, NULL


-- ── Envío 2 · quién lo ve (opcional) ─────────────────────────────────────────
--
-- Se lo asigna a quienes hoy ven «Viajes completados». Se puede correr más de una vez.

INSERT IGNORE INTO `kpi_suscriptores` (`kpi_clave`, `user_id`)
SELECT 'diesel_galon', s.user_id
  FROM `kpi_suscriptores` s
 WHERE s.kpi_clave = 'viajes_completados';

-- Comprobación: SELECT kpi_clave, COUNT(*) FROM kpi_suscriptores GROUP BY kpi_clave;
--               → diesel_galon con el mismo número que viajes_completados
