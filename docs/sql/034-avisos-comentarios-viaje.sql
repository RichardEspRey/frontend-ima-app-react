-- Campana · carga inicial del aviso de comentarios de viaje (2026-12-17)
--
--   viaje_comentario · alguien escribió o cambió el comentario de una etapa
--
-- Un solo envío y opcional: la tabla `notif_suscriptores` (SQL 010) ya existe y no
-- cambia. Deja suscritos a los Admin y a quienes hoy tienen el Administrador de viajes
-- (`viajes_admin`). Sin correrlo, la lista arranca vacía y se llena desde Notificaciones
-- manager. No borra ni modifica nada y se puede correr más de una vez.
-- Subir antes el `Notifications.php` que ya reconoce esta categoría.

INSERT IGNORE INTO `notif_suscriptores` (`categoria`, `user_id`)
SELECT 'viaje_comentario', uc.id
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
               AND f.feature_key = 'viajes_admin'
           )
       );

-- Comprobación: SELECT categoria, COUNT(*) FROM notif_suscriptores WHERE categoria = 'viaje_comentario';
