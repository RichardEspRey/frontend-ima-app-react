-- 029 · Usuarios: dar de baja a quien ya no trabaja en IMA
--
-- `Users_credentials.active` ya existe (todas las cuentas en 1 al 2026-12-15), pero no
-- guardaba cuándo ni quién dio de baja a alguien, ni por qué. Este script agrega esas tres
-- columnas. Nunca se borra una cuenta: sus gastos, viajes y la bitácora siguen apuntando a
-- su id, y se puede reactivar.
--
-- Va ANTES de subir el features.php nuevo: su `get_users` lee estas columnas y, sin ellas,
-- el Gestor de accesos no carga.
--
-- `Users_credentials` tiene triggers de la bitácora (bit_*). Agregar columnas no los rompe;
-- las columnas nuevas no quedan en la bitácora hasta regenerar sus triggers con
-- generar-triggers-bitacora.py, y no hace falta: el cambio de `active` sí queda registrado.
--
-- Se entrega en envíos separados (phpMyAdmin de GoDaddy no tiene transacciones entre envíos).

-- ── Envío 1 · columnas ───────────────────────────────────────────────────────

ALTER TABLE `Users_credentials`
  ADD COLUMN `baja_fecha`  DATETIME NULL DEFAULT NULL AFTER `active`,
  ADD COLUMN `baja_por`    INT(11)  NULL DEFAULT NULL AFTER `baja_fecha`,
  ADD COLUMN `baja_motivo` VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL AFTER `baja_por`;


-- ── Envío 2 · comprobación (solo lectura) ────────────────────────────────────

SELECT id, name, type, active, baja_fecha, baja_por, baja_motivo
  FROM `Users_credentials`
 ORDER BY id;

-- Debe salir cada cuenta con baja_fecha, baja_por y baja_motivo en NULL, y active en 1.
-- Si alguna cuenta ya estaba en active = 0 sin fecha, el Gestor la muestra como
-- «Dada de baja» sin fecha; no hay que hacer nada.
