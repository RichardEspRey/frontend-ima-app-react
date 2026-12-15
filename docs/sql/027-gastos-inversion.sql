-- 027 · Gastos: Terreno pasa de «Otros» a «Inversión»
--
-- La categoría Terreno (id_categoria 32) ya cuelga del tipo nuevo «inversion»
-- (id_tipo_gasto 15) en `categorias_mantenimiento`, pero los conceptos que se capturaron
-- antes siguen con el tipo Otros (14) en `detalles_gasto`. Este script:
--
--   1. Respalda esos conceptos.
--   2. Los pasa al tipo 15 y le pone acento al nombre del tipo: «Inversión».
--   3. (Después de revisar) borra el respaldo.
--
-- El nombre del tipo sale de la base en la web, la app móvil y las gráficas, así que con
-- renombrarlo aquí se ve igual en todos lados.
--
-- Al 2026-12-15 getAllGastos muestra 38 conceptos Otros + Terreno y 5 ya en inversion.
-- `detalles_gasto` tiene triggers de la bitácora: el UPDATE queda registrado, no estorba.
--
-- Se entrega en envíos separados (phpMyAdmin de GoDaddy no tiene transacciones entre envíos).

-- ── Envío 1 · respaldo ───────────────────────────────────────────────────────

CREATE TABLE `detalles_gasto_bkp_20261215` AS
SELECT *
  FROM `detalles_gasto`
 WHERE `id_tipo_gasto` = 14
   AND `id_categoria_mantenimiento` = 32;

-- Comprobación: SELECT COUNT(*) FROM detalles_gasto_bkp_20261215;
--               → 38 o un poco más (getAllGastos no cuenta los gastos borrados)


-- ── Envío 2 · migración y nombre ─────────────────────────────────────────────

UPDATE `detalles_gasto`
   SET `id_tipo_gasto` = 15
 WHERE `id_tipo_gasto` = 14
   AND `id_categoria_mantenimiento` = 32;

UPDATE `tipos_gasto`
   SET `nombre_tipo_gasto` = 'Inversión'
 WHERE `id_tipo_gasto` = 15;

-- Comprobación: SELECT COUNT(*) FROM detalles_gasto WHERE id_tipo_gasto = 14 AND id_categoria_mantenimiento = 32;
--               → 0
--               SELECT COUNT(*) FROM detalles_gasto WHERE id_tipo_gasto = 15 AND id_categoria_mantenimiento = 32;
--               → lo del respaldo + los 5 que ya estaban
--               SELECT nombre_tipo_gasto FROM tipos_gasto WHERE id_tipo_gasto = 15;
--               → Inversión


-- ── Si hay que deshacerlo ────────────────────────────────────────────────────
--
-- UPDATE detalles_gasto d
--   JOIN detalles_gasto_bkp_20261215 b ON b.id_detalle_gasto = d.id_detalle_gasto
--    SET d.id_tipo_gasto = b.id_tipo_gasto;
-- UPDATE tipos_gasto SET nombre_tipo_gasto = 'inversion' WHERE id_tipo_gasto = 15;


-- ── Envío 3 · limpieza (unos días después, cuando ya se vio bien) ────────────
--
-- DROP TABLE `detalles_gasto_bkp_20261215`;
