-- Campana · carga inicial de los tres avisos de documentos
--
--   doc_por_vencer · a un documento de IMA, Conductores, Camiones o Cajas le falta un mes
--   doc_vencido    · el documento ya venció (avisa al día siguiente)
--   doc_semanal    · cada lunes a las 10:00, cuántos hay vencidos y por vencer por módulo
--
-- Un solo envío y opcional: la tabla `notif_suscriptores` (SQL 010) ya existe y no
-- cambia. Deja suscritos a los Admin y a quienes hoy ven algún módulo de IMA Manager
-- (Documentos, Conductores, Camiones o Cajas); sin correrlo, las tres listas arrancan
-- vacías y se llenan desde Notificaciones manager. No borra ni modifica nada y se
-- puede correr más de una vez.
-- Subir antes el `Notifications.php` que ya reconoce estas tres categorías.

INSERT IGNORE INTO `notif_suscriptores` (`categoria`, `user_id`)
SELECT c.categoria, uc.id
  FROM (
        SELECT 'doc_por_vencer' AS categoria
        UNION ALL SELECT 'doc_vencido'
        UNION ALL SELECT 'doc_semanal'
       ) c
  JOIN `Users_credentials` uc
    ON uc.type <> 'Driver' AND COALESCE(uc.active, 1) = 1
 WHERE LOWER(uc.type) = 'admin'
    OR EXISTS (
        SELECT 1
          FROM `user_feature_flags` uff
          JOIN `features` f ON f.feature_id = uff.feature_id
         WHERE uff.user_id = uc.id
           AND uff.enabled = 1
           AND f.feature_key IN ('ima_documentos', 'ima_conductores', 'ima_camiones', 'ima_cajas')
       );
