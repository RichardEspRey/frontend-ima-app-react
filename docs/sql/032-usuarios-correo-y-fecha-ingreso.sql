-- 032 · Usuarios: correo de la empresa y fecha de entrada
--
-- Mi perfil muestra el correo de la empresa y la fecha de entrada de cada persona. Ninguno
-- de los dos existía: `user` es el nombre de usuario, no un correo (ninguna de las 35 cuentas
-- trae @ al 2026-12-17). Este script agrega las dos columnas vacías; se llenan desde el
-- Gestor de accesos.
--
-- Va ANTES de subir el features.php nuevo: su `get_users` y su `mi_perfil` leen estas
-- columnas y, sin ellas, el Gestor de accesos no carga.
--
-- `Users_credentials` tiene triggers de la bitácora (bit_*). Agregar columnas no los rompe;
-- las nuevas no quedan en la bitácora hasta regenerar sus triggers, y no hace falta.
--
-- Se entrega en envíos separados (phpMyAdmin de GoDaddy no tiene transacciones entre envíos).

-- ── Envío 1 · columnas ───────────────────────────────────────────────────────

ALTER TABLE `Users_credentials`
  ADD COLUMN `correo`        VARCHAR(150) NULL DEFAULT NULL AFTER `name`,
  ADD COLUMN `fecha_ingreso` DATE         NULL DEFAULT NULL AFTER `correo`;


-- ── Envío 2 · comprobación (solo lectura) ────────────────────────────────────

SELECT id, name, type, correo, fecha_ingreso
  FROM `Users_credentials`
 ORDER BY id;

-- Debe salir cada cuenta con correo y fecha_ingreso en NULL.
