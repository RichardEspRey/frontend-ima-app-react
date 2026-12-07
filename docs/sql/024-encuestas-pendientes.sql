-- Encuestas · «Antes del viaje» no genera pendientes y la contesta quien despacha
--
-- Decidido por Emiliano el 2026-12-07:
-- · «Antes del viaje» se contesta al dar SALIDA y nunca aparece en Pendientes.
--   La responde cualquiera que pueda despachar: su permiso pasa a ser el de la
--   pestaña Despacho (`viajes_tab_despacho`) en lugar de uno aparte, para que nadie
--   pueda dar salida sin que se le abra.
-- · «Después del viaje» sigue igual: la contesta quien tenga
--   `encuesta_viaje_despues_responder` (Angélica, y Richard para probar); si marca
--   Almost Over otra persona, queda en Pendientes.
--
-- ORDEN: correr este SQL ANTES de subir el encuestas.php nuevo. El PHP nuevo lee la
-- columna `genera_pendientes`; si se sube primero, encuestas.php falla hasta que
-- exista (y los botones siguen funcionando sin encuesta mientras tanto).
--
-- Son DOS envíos. Ninguno borra datos.


-- ── Envío 1 · la columna ──────────────────────────────────────────────────────
-- La tabla `encuestas` no tiene triggers de bitácora, así que agregar la columna no
-- rompe nada. Nace en 1: todas las encuestas siguen generando pendientes.

ALTER TABLE `encuestas`
  ADD COLUMN `genera_pendientes` TINYINT(1) NOT NULL DEFAULT 1
      COMMENT '1: si nadie la contesta al hacer la acción, aparece en Pendientes'
      AFTER `aplica_desde`;


-- ── Envío 2 · «Antes del viaje» ───────────────────────────────────────────────

UPDATE `encuestas`
   SET `genera_pendientes` = 0,
       `permiso` = 'viajes_tab_despacho'
 WHERE `clave` = 'viaje_antes';

-- Comprobación:
-- SELECT clave, permiso, genera_pendientes FROM encuestas;
-- → viaje_antes   viajes_tab_despacho                0
--   viaje_despues encuesta_viaje_despues_responder   1
--
-- El permiso «Responder encuesta Antes del viaje» (encuesta_viaje_antes_responder)
-- queda sin uso: la app ya no lo muestra en el Gestor de accesos. Se puede dejar o
-- borrar más adelante (primero sus filas de user_feature_flags).
