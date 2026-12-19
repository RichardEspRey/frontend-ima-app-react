-- Campana · carga inicial del aviso de viajes sin diesel (2026-12-18)
--
--   viaje_sin_diesel · un viaje de EE. UU. pasó a Almost Over sin cargas de diesel
--
-- Un solo envío y opcional: la tabla `notif_suscriptores` (SQL 010) ya existe y no
-- cambia. Deja suscritos a los Admin y a quienes hoy tienen Gastos diesel
-- (`gastos_diesel`). Sin correrlo, la lista arranca vacía y se llena desde Notificaciones
-- manager. No borra ni modifica nada y se puede correr más de una vez.
-- Subir antes el `Notifications.php` que ya reconoce esta categoría.

INSERT IGNORE INTO `notif_suscriptores` (`categoria`, `user_id`)
SELECT 'viaje_sin_diesel', uc.id
  FROM `Users_credentials` uc
 WHERE uc.type <> 'Driver' AND COALESCE(uc.active, 1) = 1
   AND (
        LOWER(uc.type) = 'admin'
        OR EXISTS (
            SELECT 1
              FROM `user_feature_flags` uff
              JOIN `features` f ON f.feature_id = uff.feature_id
             WHERE uff.user_id = uc.id
               AND uff.enabled = 1
               AND f.feature_key = 'gastos_diesel'
           )
       );

-- Comprobación: SELECT categoria, COUNT(*) FROM notif_suscriptores WHERE categoria = 'viaje_sin_diesel';
