-- Bitácora · triggers de «antes y después», tanda 6
--
-- NO CORRER EN phpMyAdmin. Creados ahí quedarían con el usuario temporal de cPanel y
-- fallarían con el error 1449, como crud_diesel. Se instalan con
-- docs/backend/bitacora_triggers.php, que usa la conexión de la app.
-- Este archivo es la copia para revisar; el PHP lleva exactamente las mismas sentencias.
--
-- Tablas: kpis, kpi_suscriptores, gastos_solicitudes_eliminacion, encuestas, encuesta_categorias, encuesta_preguntas, encuesta_escalas, encuesta_escala_opciones, calificacion_modelos, encuesta_respuestas, encuesta_respuesta_valores, diesel_tickets, gastos_viaje_tickets
-- Generado desde docs/sql/bitacora-esquema-2026-12-19.json con
-- docs/sql/generar-triggers-bitacora.py.
--
-- Qué hace cada uno: al dar de alta guarda el registro completo; al editar guarda solo
-- las columnas que cambiaron (y nada si no cambió ninguna); al borrar guarda el registro
-- completo. Columnas que nunca se guardan: ninguna.
-- Quién y en qué petición salen de @ima_usuario y @ima_peticion, que pone conexion.php
-- en cada conexión. Si algo falla dentro del trigger, el manejador lo traga y el guardado
-- sigue.
--
-- No modifican ninguna tabla ni agregan columnas. Antes de RENOMBRAR o BORRAR una
-- columna de estas tablas hay que quitar sus triggers (accion=quitar&tabla=…).

-- bit_kpis_ins
CREATE TRIGGER `bit_kpis_ins` AFTER INSERT ON `kpis` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'kpis', CONCAT_WS('-', NEW.`clave`), 'I', NULL, JSON_OBJECT('clave', NEW.`clave`, 'modulo', NEW.`modulo`, 'nombre', NEW.`nombre`, 'descripcion', NEW.`descripcion`, 'unidad', NEW.`unidad`, 'decimales', NEW.`decimales`, 'sentido', NEW.`sentido`, 'meta', NEW.`meta`, 'base_fecha', NEW.`base_fecha`, 'orden', NEW.`orden`, 'activo', NEW.`activo`, 'actualizado_por', NEW.`actualizado_por`, 'actualizado_en', NEW.`actualizado_en`));
END;

-- bit_kpis_upd
CREATE TRIGGER `bit_kpis_upd` AFTER UPDATE ON `kpis` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`clave` <=> NEW.`clave`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."clave"', OLD.`clave`);
    SET v_despues = JSON_INSERT(v_despues, '$."clave"', NEW.`clave`);
  END IF;
  IF NOT (OLD.`modulo` <=> NEW.`modulo`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."modulo"', OLD.`modulo`);
    SET v_despues = JSON_INSERT(v_despues, '$."modulo"', NEW.`modulo`);
  END IF;
  IF NOT (OLD.`nombre` <=> NEW.`nombre`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."nombre"', OLD.`nombre`);
    SET v_despues = JSON_INSERT(v_despues, '$."nombre"', NEW.`nombre`);
  END IF;
  IF NOT (OLD.`descripcion` <=> NEW.`descripcion`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."descripcion"', OLD.`descripcion`);
    SET v_despues = JSON_INSERT(v_despues, '$."descripcion"', NEW.`descripcion`);
  END IF;
  IF NOT (OLD.`unidad` <=> NEW.`unidad`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."unidad"', OLD.`unidad`);
    SET v_despues = JSON_INSERT(v_despues, '$."unidad"', NEW.`unidad`);
  END IF;
  IF NOT (OLD.`decimales` <=> NEW.`decimales`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."decimales"', OLD.`decimales`);
    SET v_despues = JSON_INSERT(v_despues, '$."decimales"', NEW.`decimales`);
  END IF;
  IF NOT (OLD.`sentido` <=> NEW.`sentido`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."sentido"', OLD.`sentido`);
    SET v_despues = JSON_INSERT(v_despues, '$."sentido"', NEW.`sentido`);
  END IF;
  IF NOT (OLD.`meta` <=> NEW.`meta`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."meta"', OLD.`meta`);
    SET v_despues = JSON_INSERT(v_despues, '$."meta"', NEW.`meta`);
  END IF;
  IF NOT (OLD.`base_fecha` <=> NEW.`base_fecha`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."base_fecha"', OLD.`base_fecha`);
    SET v_despues = JSON_INSERT(v_despues, '$."base_fecha"', NEW.`base_fecha`);
  END IF;
  IF NOT (OLD.`orden` <=> NEW.`orden`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."orden"', OLD.`orden`);
    SET v_despues = JSON_INSERT(v_despues, '$."orden"', NEW.`orden`);
  END IF;
  IF NOT (OLD.`activo` <=> NEW.`activo`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."activo"', OLD.`activo`);
    SET v_despues = JSON_INSERT(v_despues, '$."activo"', NEW.`activo`);
  END IF;
  IF NOT (OLD.`actualizado_por` <=> NEW.`actualizado_por`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."actualizado_por"', OLD.`actualizado_por`);
    SET v_despues = JSON_INSERT(v_despues, '$."actualizado_por"', NEW.`actualizado_por`);
  END IF;
  IF NOT (OLD.`actualizado_en` <=> NEW.`actualizado_en`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."actualizado_en"', OLD.`actualizado_en`);
    SET v_despues = JSON_INSERT(v_despues, '$."actualizado_en"', NEW.`actualizado_en`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'kpis', CONCAT_WS('-', NEW.`clave`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_kpis_del
CREATE TRIGGER `bit_kpis_del` AFTER DELETE ON `kpis` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'kpis', CONCAT_WS('-', OLD.`clave`), 'D', JSON_OBJECT('clave', OLD.`clave`, 'modulo', OLD.`modulo`, 'nombre', OLD.`nombre`, 'descripcion', OLD.`descripcion`, 'unidad', OLD.`unidad`, 'decimales', OLD.`decimales`, 'sentido', OLD.`sentido`, 'meta', OLD.`meta`, 'base_fecha', OLD.`base_fecha`, 'orden', OLD.`orden`, 'activo', OLD.`activo`, 'actualizado_por', OLD.`actualizado_por`, 'actualizado_en', OLD.`actualizado_en`), NULL);
END;

-- bit_kpi_suscriptores_ins
CREATE TRIGGER `bit_kpi_suscriptores_ins` AFTER INSERT ON `kpi_suscriptores` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'kpi_suscriptores', CONCAT_WS('-', NEW.`kpi_clave`, NEW.`user_id`), 'I', NULL, JSON_OBJECT('kpi_clave', NEW.`kpi_clave`, 'user_id', NEW.`user_id`, 'creado_por', NEW.`creado_por`, 'creado_en', NEW.`creado_en`));
END;

-- bit_kpi_suscriptores_upd
CREATE TRIGGER `bit_kpi_suscriptores_upd` AFTER UPDATE ON `kpi_suscriptores` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`kpi_clave` <=> NEW.`kpi_clave`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."kpi_clave"', OLD.`kpi_clave`);
    SET v_despues = JSON_INSERT(v_despues, '$."kpi_clave"', NEW.`kpi_clave`);
  END IF;
  IF NOT (OLD.`user_id` <=> NEW.`user_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."user_id"', OLD.`user_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."user_id"', NEW.`user_id`);
  END IF;
  IF NOT (OLD.`creado_por` <=> NEW.`creado_por`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."creado_por"', OLD.`creado_por`);
    SET v_despues = JSON_INSERT(v_despues, '$."creado_por"', NEW.`creado_por`);
  END IF;
  IF NOT (OLD.`creado_en` <=> NEW.`creado_en`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."creado_en"', OLD.`creado_en`);
    SET v_despues = JSON_INSERT(v_despues, '$."creado_en"', NEW.`creado_en`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'kpi_suscriptores', CONCAT_WS('-', NEW.`kpi_clave`, NEW.`user_id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_kpi_suscriptores_del
CREATE TRIGGER `bit_kpi_suscriptores_del` AFTER DELETE ON `kpi_suscriptores` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'kpi_suscriptores', CONCAT_WS('-', OLD.`kpi_clave`, OLD.`user_id`), 'D', JSON_OBJECT('kpi_clave', OLD.`kpi_clave`, 'user_id', OLD.`user_id`, 'creado_por', OLD.`creado_por`, 'creado_en', OLD.`creado_en`), NULL);
END;

-- bit_gastos_solicitudes_eliminacion_ins
CREATE TRIGGER `bit_gastos_solicitudes_eliminacion_ins` AFTER INSERT ON `gastos_solicitudes_eliminacion` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'gastos_solicitudes_eliminacion', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'id_gasto', NEW.`id_gasto`, 'motivo', NEW.`motivo`, 'solicitado_por', NEW.`solicitado_por`, 'solicitado_en', NEW.`solicitado_en`, 'estado', NEW.`estado`, 'revisado_por', NEW.`revisado_por`, 'revisado_en', NEW.`revisado_en`, 'nota_revision', NEW.`nota_revision`));
END;

-- bit_gastos_solicitudes_eliminacion_upd
CREATE TRIGGER `bit_gastos_solicitudes_eliminacion_upd` AFTER UPDATE ON `gastos_solicitudes_eliminacion` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`id_gasto` <=> NEW.`id_gasto`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id_gasto"', OLD.`id_gasto`);
    SET v_despues = JSON_INSERT(v_despues, '$."id_gasto"', NEW.`id_gasto`);
  END IF;
  IF NOT (OLD.`motivo` <=> NEW.`motivo`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."motivo"', OLD.`motivo`);
    SET v_despues = JSON_INSERT(v_despues, '$."motivo"', NEW.`motivo`);
  END IF;
  IF NOT (OLD.`solicitado_por` <=> NEW.`solicitado_por`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."solicitado_por"', OLD.`solicitado_por`);
    SET v_despues = JSON_INSERT(v_despues, '$."solicitado_por"', NEW.`solicitado_por`);
  END IF;
  IF NOT (OLD.`solicitado_en` <=> NEW.`solicitado_en`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."solicitado_en"', OLD.`solicitado_en`);
    SET v_despues = JSON_INSERT(v_despues, '$."solicitado_en"', NEW.`solicitado_en`);
  END IF;
  IF NOT (OLD.`estado` <=> NEW.`estado`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."estado"', OLD.`estado`);
    SET v_despues = JSON_INSERT(v_despues, '$."estado"', NEW.`estado`);
  END IF;
  IF NOT (OLD.`revisado_por` <=> NEW.`revisado_por`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."revisado_por"', OLD.`revisado_por`);
    SET v_despues = JSON_INSERT(v_despues, '$."revisado_por"', NEW.`revisado_por`);
  END IF;
  IF NOT (OLD.`revisado_en` <=> NEW.`revisado_en`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."revisado_en"', OLD.`revisado_en`);
    SET v_despues = JSON_INSERT(v_despues, '$."revisado_en"', NEW.`revisado_en`);
  END IF;
  IF NOT (OLD.`nota_revision` <=> NEW.`nota_revision`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."nota_revision"', OLD.`nota_revision`);
    SET v_despues = JSON_INSERT(v_despues, '$."nota_revision"', NEW.`nota_revision`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'gastos_solicitudes_eliminacion', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_gastos_solicitudes_eliminacion_del
CREATE TRIGGER `bit_gastos_solicitudes_eliminacion_del` AFTER DELETE ON `gastos_solicitudes_eliminacion` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'gastos_solicitudes_eliminacion', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'id_gasto', OLD.`id_gasto`, 'motivo', OLD.`motivo`, 'solicitado_por', OLD.`solicitado_por`, 'solicitado_en', OLD.`solicitado_en`, 'estado', OLD.`estado`, 'revisado_por', OLD.`revisado_por`, 'revisado_en', OLD.`revisado_en`, 'nota_revision', OLD.`nota_revision`), NULL);
END;

-- bit_encuestas_ins
CREATE TRIGGER `bit_encuestas_ins` AFTER INSERT ON `encuestas` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuestas', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'clave', NEW.`clave`, 'nombre', NEW.`nombre`, 'descripcion', NEW.`descripcion`, 'evento', NEW.`evento`, 'contexto_tipo', NEW.`contexto_tipo`, 'sujeto_tipo', NEW.`sujeto_tipo`, 'escala_id', NEW.`escala_id`, 'calificacion_id', NEW.`calificacion_id`, 'permiso', NEW.`permiso`, 'aplica_desde', NEW.`aplica_desde`, 'genera_pendientes', NEW.`genera_pendientes`, 'orden', NEW.`orden`, 'activa', NEW.`activa`, 'creada_en', NEW.`creada_en`));
END;

-- bit_encuestas_upd
CREATE TRIGGER `bit_encuestas_upd` AFTER UPDATE ON `encuestas` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`clave` <=> NEW.`clave`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."clave"', OLD.`clave`);
    SET v_despues = JSON_INSERT(v_despues, '$."clave"', NEW.`clave`);
  END IF;
  IF NOT (OLD.`nombre` <=> NEW.`nombre`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."nombre"', OLD.`nombre`);
    SET v_despues = JSON_INSERT(v_despues, '$."nombre"', NEW.`nombre`);
  END IF;
  IF NOT (OLD.`descripcion` <=> NEW.`descripcion`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."descripcion"', OLD.`descripcion`);
    SET v_despues = JSON_INSERT(v_despues, '$."descripcion"', NEW.`descripcion`);
  END IF;
  IF NOT (OLD.`evento` <=> NEW.`evento`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."evento"', OLD.`evento`);
    SET v_despues = JSON_INSERT(v_despues, '$."evento"', NEW.`evento`);
  END IF;
  IF NOT (OLD.`contexto_tipo` <=> NEW.`contexto_tipo`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."contexto_tipo"', OLD.`contexto_tipo`);
    SET v_despues = JSON_INSERT(v_despues, '$."contexto_tipo"', NEW.`contexto_tipo`);
  END IF;
  IF NOT (OLD.`sujeto_tipo` <=> NEW.`sujeto_tipo`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."sujeto_tipo"', OLD.`sujeto_tipo`);
    SET v_despues = JSON_INSERT(v_despues, '$."sujeto_tipo"', NEW.`sujeto_tipo`);
  END IF;
  IF NOT (OLD.`escala_id` <=> NEW.`escala_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."escala_id"', OLD.`escala_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."escala_id"', NEW.`escala_id`);
  END IF;
  IF NOT (OLD.`calificacion_id` <=> NEW.`calificacion_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."calificacion_id"', OLD.`calificacion_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."calificacion_id"', NEW.`calificacion_id`);
  END IF;
  IF NOT (OLD.`permiso` <=> NEW.`permiso`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."permiso"', OLD.`permiso`);
    SET v_despues = JSON_INSERT(v_despues, '$."permiso"', NEW.`permiso`);
  END IF;
  IF NOT (OLD.`aplica_desde` <=> NEW.`aplica_desde`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."aplica_desde"', OLD.`aplica_desde`);
    SET v_despues = JSON_INSERT(v_despues, '$."aplica_desde"', NEW.`aplica_desde`);
  END IF;
  IF NOT (OLD.`genera_pendientes` <=> NEW.`genera_pendientes`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."genera_pendientes"', OLD.`genera_pendientes`);
    SET v_despues = JSON_INSERT(v_despues, '$."genera_pendientes"', NEW.`genera_pendientes`);
  END IF;
  IF NOT (OLD.`orden` <=> NEW.`orden`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."orden"', OLD.`orden`);
    SET v_despues = JSON_INSERT(v_despues, '$."orden"', NEW.`orden`);
  END IF;
  IF NOT (OLD.`activa` <=> NEW.`activa`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."activa"', OLD.`activa`);
    SET v_despues = JSON_INSERT(v_despues, '$."activa"', NEW.`activa`);
  END IF;
  IF NOT (OLD.`creada_en` <=> NEW.`creada_en`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."creada_en"', OLD.`creada_en`);
    SET v_despues = JSON_INSERT(v_despues, '$."creada_en"', NEW.`creada_en`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuestas', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_encuestas_del
CREATE TRIGGER `bit_encuestas_del` AFTER DELETE ON `encuestas` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuestas', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'clave', OLD.`clave`, 'nombre', OLD.`nombre`, 'descripcion', OLD.`descripcion`, 'evento', OLD.`evento`, 'contexto_tipo', OLD.`contexto_tipo`, 'sujeto_tipo', OLD.`sujeto_tipo`, 'escala_id', OLD.`escala_id`, 'calificacion_id', OLD.`calificacion_id`, 'permiso', OLD.`permiso`, 'aplica_desde', OLD.`aplica_desde`, 'genera_pendientes', OLD.`genera_pendientes`, 'orden', OLD.`orden`, 'activa', OLD.`activa`, 'creada_en', OLD.`creada_en`), NULL);
END;

-- bit_encuesta_categorias_ins
CREATE TRIGGER `bit_encuesta_categorias_ins` AFTER INSERT ON `encuesta_categorias` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_categorias', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'clave', NEW.`clave`, 'nombre', NEW.`nombre`, 'orden', NEW.`orden`));
END;

-- bit_encuesta_categorias_upd
CREATE TRIGGER `bit_encuesta_categorias_upd` AFTER UPDATE ON `encuesta_categorias` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`clave` <=> NEW.`clave`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."clave"', OLD.`clave`);
    SET v_despues = JSON_INSERT(v_despues, '$."clave"', NEW.`clave`);
  END IF;
  IF NOT (OLD.`nombre` <=> NEW.`nombre`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."nombre"', OLD.`nombre`);
    SET v_despues = JSON_INSERT(v_despues, '$."nombre"', NEW.`nombre`);
  END IF;
  IF NOT (OLD.`orden` <=> NEW.`orden`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."orden"', OLD.`orden`);
    SET v_despues = JSON_INSERT(v_despues, '$."orden"', NEW.`orden`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_categorias', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_encuesta_categorias_del
CREATE TRIGGER `bit_encuesta_categorias_del` AFTER DELETE ON `encuesta_categorias` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_categorias', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'clave', OLD.`clave`, 'nombre', OLD.`nombre`, 'orden', OLD.`orden`), NULL);
END;

-- bit_encuesta_preguntas_ins
CREATE TRIGGER `bit_encuesta_preguntas_ins` AFTER INSERT ON `encuesta_preguntas` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_preguntas', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'encuesta_id', NEW.`encuesta_id`, 'categoria_id', NEW.`categoria_id`, 'texto', NEW.`texto`, 'puntos', NEW.`puntos`, 'orden', NEW.`orden`, 'activa', NEW.`activa`));
END;

-- bit_encuesta_preguntas_upd
CREATE TRIGGER `bit_encuesta_preguntas_upd` AFTER UPDATE ON `encuesta_preguntas` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`encuesta_id` <=> NEW.`encuesta_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."encuesta_id"', OLD.`encuesta_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."encuesta_id"', NEW.`encuesta_id`);
  END IF;
  IF NOT (OLD.`categoria_id` <=> NEW.`categoria_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."categoria_id"', OLD.`categoria_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."categoria_id"', NEW.`categoria_id`);
  END IF;
  IF NOT (OLD.`texto` <=> NEW.`texto`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."texto"', OLD.`texto`);
    SET v_despues = JSON_INSERT(v_despues, '$."texto"', NEW.`texto`);
  END IF;
  IF NOT (OLD.`puntos` <=> NEW.`puntos`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."puntos"', OLD.`puntos`);
    SET v_despues = JSON_INSERT(v_despues, '$."puntos"', NEW.`puntos`);
  END IF;
  IF NOT (OLD.`orden` <=> NEW.`orden`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."orden"', OLD.`orden`);
    SET v_despues = JSON_INSERT(v_despues, '$."orden"', NEW.`orden`);
  END IF;
  IF NOT (OLD.`activa` <=> NEW.`activa`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."activa"', OLD.`activa`);
    SET v_despues = JSON_INSERT(v_despues, '$."activa"', NEW.`activa`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_preguntas', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_encuesta_preguntas_del
CREATE TRIGGER `bit_encuesta_preguntas_del` AFTER DELETE ON `encuesta_preguntas` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_preguntas', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'encuesta_id', OLD.`encuesta_id`, 'categoria_id', OLD.`categoria_id`, 'texto', OLD.`texto`, 'puntos', OLD.`puntos`, 'orden', OLD.`orden`, 'activa', OLD.`activa`), NULL);
END;

-- bit_encuesta_escalas_ins
CREATE TRIGGER `bit_encuesta_escalas_ins` AFTER INSERT ON `encuesta_escalas` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_escalas', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'clave', NEW.`clave`, 'nombre', NEW.`nombre`));
END;

-- bit_encuesta_escalas_upd
CREATE TRIGGER `bit_encuesta_escalas_upd` AFTER UPDATE ON `encuesta_escalas` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`clave` <=> NEW.`clave`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."clave"', OLD.`clave`);
    SET v_despues = JSON_INSERT(v_despues, '$."clave"', NEW.`clave`);
  END IF;
  IF NOT (OLD.`nombre` <=> NEW.`nombre`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."nombre"', OLD.`nombre`);
    SET v_despues = JSON_INSERT(v_despues, '$."nombre"', NEW.`nombre`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_escalas', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_encuesta_escalas_del
CREATE TRIGGER `bit_encuesta_escalas_del` AFTER DELETE ON `encuesta_escalas` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_escalas', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'clave', OLD.`clave`, 'nombre', OLD.`nombre`), NULL);
END;

-- bit_encuesta_escala_opciones_ins
CREATE TRIGGER `bit_encuesta_escala_opciones_ins` AFTER INSERT ON `encuesta_escala_opciones` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_escala_opciones', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'escala_id', NEW.`escala_id`, 'valor', NEW.`valor`, 'etiqueta', NEW.`etiqueta`, 'fraccion', NEW.`fraccion`));
END;

-- bit_encuesta_escala_opciones_upd
CREATE TRIGGER `bit_encuesta_escala_opciones_upd` AFTER UPDATE ON `encuesta_escala_opciones` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`escala_id` <=> NEW.`escala_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."escala_id"', OLD.`escala_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."escala_id"', NEW.`escala_id`);
  END IF;
  IF NOT (OLD.`valor` <=> NEW.`valor`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."valor"', OLD.`valor`);
    SET v_despues = JSON_INSERT(v_despues, '$."valor"', NEW.`valor`);
  END IF;
  IF NOT (OLD.`etiqueta` <=> NEW.`etiqueta`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."etiqueta"', OLD.`etiqueta`);
    SET v_despues = JSON_INSERT(v_despues, '$."etiqueta"', NEW.`etiqueta`);
  END IF;
  IF NOT (OLD.`fraccion` <=> NEW.`fraccion`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."fraccion"', OLD.`fraccion`);
    SET v_despues = JSON_INSERT(v_despues, '$."fraccion"', NEW.`fraccion`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_escala_opciones', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_encuesta_escala_opciones_del
CREATE TRIGGER `bit_encuesta_escala_opciones_del` AFTER DELETE ON `encuesta_escala_opciones` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_escala_opciones', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'escala_id', OLD.`escala_id`, 'valor', OLD.`valor`, 'etiqueta', OLD.`etiqueta`, 'fraccion', OLD.`fraccion`), NULL);
END;

-- bit_calificacion_modelos_ins
CREATE TRIGGER `bit_calificacion_modelos_ins` AFTER INSERT ON `calificacion_modelos` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'calificacion_modelos', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'clave', NEW.`clave`, 'nombre', NEW.`nombre`, 'sujeto_tipo', NEW.`sujeto_tipo`, 'contexto_tipo', NEW.`contexto_tipo`, 'base', NEW.`base`, 'ventana', NEW.`ventana`, 'activo', NEW.`activo`));
END;

-- bit_calificacion_modelos_upd
CREATE TRIGGER `bit_calificacion_modelos_upd` AFTER UPDATE ON `calificacion_modelos` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`clave` <=> NEW.`clave`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."clave"', OLD.`clave`);
    SET v_despues = JSON_INSERT(v_despues, '$."clave"', NEW.`clave`);
  END IF;
  IF NOT (OLD.`nombre` <=> NEW.`nombre`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."nombre"', OLD.`nombre`);
    SET v_despues = JSON_INSERT(v_despues, '$."nombre"', NEW.`nombre`);
  END IF;
  IF NOT (OLD.`sujeto_tipo` <=> NEW.`sujeto_tipo`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."sujeto_tipo"', OLD.`sujeto_tipo`);
    SET v_despues = JSON_INSERT(v_despues, '$."sujeto_tipo"', NEW.`sujeto_tipo`);
  END IF;
  IF NOT (OLD.`contexto_tipo` <=> NEW.`contexto_tipo`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."contexto_tipo"', OLD.`contexto_tipo`);
    SET v_despues = JSON_INSERT(v_despues, '$."contexto_tipo"', NEW.`contexto_tipo`);
  END IF;
  IF NOT (OLD.`base` <=> NEW.`base`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."base"', OLD.`base`);
    SET v_despues = JSON_INSERT(v_despues, '$."base"', NEW.`base`);
  END IF;
  IF NOT (OLD.`ventana` <=> NEW.`ventana`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."ventana"', OLD.`ventana`);
    SET v_despues = JSON_INSERT(v_despues, '$."ventana"', NEW.`ventana`);
  END IF;
  IF NOT (OLD.`activo` <=> NEW.`activo`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."activo"', OLD.`activo`);
    SET v_despues = JSON_INSERT(v_despues, '$."activo"', NEW.`activo`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'calificacion_modelos', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_calificacion_modelos_del
CREATE TRIGGER `bit_calificacion_modelos_del` AFTER DELETE ON `calificacion_modelos` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'calificacion_modelos', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'clave', OLD.`clave`, 'nombre', OLD.`nombre`, 'sujeto_tipo', OLD.`sujeto_tipo`, 'contexto_tipo', OLD.`contexto_tipo`, 'base', OLD.`base`, 'ventana', OLD.`ventana`, 'activo', OLD.`activo`), NULL);
END;

-- bit_encuesta_respuestas_ins
CREATE TRIGGER `bit_encuesta_respuestas_ins` AFTER INSERT ON `encuesta_respuestas` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_respuestas', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'encuesta_id', NEW.`encuesta_id`, 'contexto_id', NEW.`contexto_id`, 'sujeto_id', NEW.`sujeto_id`, 'usuario_id', NEW.`usuario_id`, 'comentario', NEW.`comentario`, 'respondida_en', NEW.`respondida_en`));
END;

-- bit_encuesta_respuestas_upd
CREATE TRIGGER `bit_encuesta_respuestas_upd` AFTER UPDATE ON `encuesta_respuestas` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`encuesta_id` <=> NEW.`encuesta_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."encuesta_id"', OLD.`encuesta_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."encuesta_id"', NEW.`encuesta_id`);
  END IF;
  IF NOT (OLD.`contexto_id` <=> NEW.`contexto_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."contexto_id"', OLD.`contexto_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."contexto_id"', NEW.`contexto_id`);
  END IF;
  IF NOT (OLD.`sujeto_id` <=> NEW.`sujeto_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."sujeto_id"', OLD.`sujeto_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."sujeto_id"', NEW.`sujeto_id`);
  END IF;
  IF NOT (OLD.`usuario_id` <=> NEW.`usuario_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."usuario_id"', OLD.`usuario_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."usuario_id"', NEW.`usuario_id`);
  END IF;
  IF NOT (OLD.`comentario` <=> NEW.`comentario`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."comentario"', OLD.`comentario`);
    SET v_despues = JSON_INSERT(v_despues, '$."comentario"', NEW.`comentario`);
  END IF;
  IF NOT (OLD.`respondida_en` <=> NEW.`respondida_en`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."respondida_en"', OLD.`respondida_en`);
    SET v_despues = JSON_INSERT(v_despues, '$."respondida_en"', NEW.`respondida_en`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_respuestas', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_encuesta_respuestas_del
CREATE TRIGGER `bit_encuesta_respuestas_del` AFTER DELETE ON `encuesta_respuestas` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_respuestas', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'encuesta_id', OLD.`encuesta_id`, 'contexto_id', OLD.`contexto_id`, 'sujeto_id', OLD.`sujeto_id`, 'usuario_id', OLD.`usuario_id`, 'comentario', OLD.`comentario`, 'respondida_en', OLD.`respondida_en`), NULL);
END;

-- bit_encuesta_respuesta_valores_ins
CREATE TRIGGER `bit_encuesta_respuesta_valores_ins` AFTER INSERT ON `encuesta_respuesta_valores` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_respuesta_valores', CONCAT_WS('-', NEW.`respuesta_id`, NEW.`pregunta_id`), 'I', NULL, JSON_OBJECT('respuesta_id', NEW.`respuesta_id`, 'pregunta_id', NEW.`pregunta_id`, 'opcion_id', NEW.`opcion_id`, 'puntos_obtenidos', NEW.`puntos_obtenidos`, 'puntos_posibles', NEW.`puntos_posibles`));
END;

-- bit_encuesta_respuesta_valores_upd
CREATE TRIGGER `bit_encuesta_respuesta_valores_upd` AFTER UPDATE ON `encuesta_respuesta_valores` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`respuesta_id` <=> NEW.`respuesta_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."respuesta_id"', OLD.`respuesta_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."respuesta_id"', NEW.`respuesta_id`);
  END IF;
  IF NOT (OLD.`pregunta_id` <=> NEW.`pregunta_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."pregunta_id"', OLD.`pregunta_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."pregunta_id"', NEW.`pregunta_id`);
  END IF;
  IF NOT (OLD.`opcion_id` <=> NEW.`opcion_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."opcion_id"', OLD.`opcion_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."opcion_id"', NEW.`opcion_id`);
  END IF;
  IF NOT (OLD.`puntos_obtenidos` <=> NEW.`puntos_obtenidos`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."puntos_obtenidos"', OLD.`puntos_obtenidos`);
    SET v_despues = JSON_INSERT(v_despues, '$."puntos_obtenidos"', NEW.`puntos_obtenidos`);
  END IF;
  IF NOT (OLD.`puntos_posibles` <=> NEW.`puntos_posibles`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."puntos_posibles"', OLD.`puntos_posibles`);
    SET v_despues = JSON_INSERT(v_despues, '$."puntos_posibles"', NEW.`puntos_posibles`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_respuesta_valores', CONCAT_WS('-', NEW.`respuesta_id`, NEW.`pregunta_id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_encuesta_respuesta_valores_del
CREATE TRIGGER `bit_encuesta_respuesta_valores_del` AFTER DELETE ON `encuesta_respuesta_valores` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'encuesta_respuesta_valores', CONCAT_WS('-', OLD.`respuesta_id`, OLD.`pregunta_id`), 'D', JSON_OBJECT('respuesta_id', OLD.`respuesta_id`, 'pregunta_id', OLD.`pregunta_id`, 'opcion_id', OLD.`opcion_id`, 'puntos_obtenidos', OLD.`puntos_obtenidos`, 'puntos_posibles', OLD.`puntos_posibles`), NULL);
END;

-- bit_diesel_tickets_ins
CREATE TRIGGER `bit_diesel_tickets_ins` AFTER INSERT ON `diesel_tickets` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'diesel_tickets', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'id_register', NEW.`id_register`, 'trip_id', NEW.`trip_id`, 'url_pdf', NEW.`url_pdf`, 'fecha', NEW.`fecha`));
END;

-- bit_diesel_tickets_upd
CREATE TRIGGER `bit_diesel_tickets_upd` AFTER UPDATE ON `diesel_tickets` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`id_register` <=> NEW.`id_register`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id_register"', OLD.`id_register`);
    SET v_despues = JSON_INSERT(v_despues, '$."id_register"', NEW.`id_register`);
  END IF;
  IF NOT (OLD.`trip_id` <=> NEW.`trip_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."trip_id"', OLD.`trip_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."trip_id"', NEW.`trip_id`);
  END IF;
  IF NOT (OLD.`url_pdf` <=> NEW.`url_pdf`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."url_pdf"', OLD.`url_pdf`);
    SET v_despues = JSON_INSERT(v_despues, '$."url_pdf"', NEW.`url_pdf`);
  END IF;
  IF NOT (OLD.`fecha` <=> NEW.`fecha`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."fecha"', OLD.`fecha`);
    SET v_despues = JSON_INSERT(v_despues, '$."fecha"', NEW.`fecha`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'diesel_tickets', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_diesel_tickets_del
CREATE TRIGGER `bit_diesel_tickets_del` AFTER DELETE ON `diesel_tickets` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'diesel_tickets', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'id_register', OLD.`id_register`, 'trip_id', OLD.`trip_id`, 'url_pdf', OLD.`url_pdf`, 'fecha', OLD.`fecha`), NULL);
END;

-- bit_gastos_viaje_tickets_ins
CREATE TRIGGER `bit_gastos_viaje_tickets_ins` AFTER INSERT ON `gastos_viaje_tickets` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'gastos_viaje_tickets', CONCAT_WS('-', NEW.`id`), 'I', NULL, JSON_OBJECT('id', NEW.`id`, 'id_register', NEW.`id_register`, 'trip_id', NEW.`trip_id`, 'url_pdf', NEW.`url_pdf`, 'fecha', NEW.`fecha`));
END;

-- bit_gastos_viaje_tickets_upd
CREATE TRIGGER `bit_gastos_viaje_tickets_upd` AFTER UPDATE ON `gastos_viaje_tickets` FOR EACH ROW
BEGIN
  DECLARE v_antes LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE v_despues LONGTEXT CHARACTER SET utf8mb4 DEFAULT '{}';
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  IF NOT (OLD.`id` <=> NEW.`id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id"', OLD.`id`);
    SET v_despues = JSON_INSERT(v_despues, '$."id"', NEW.`id`);
  END IF;
  IF NOT (OLD.`id_register` <=> NEW.`id_register`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."id_register"', OLD.`id_register`);
    SET v_despues = JSON_INSERT(v_despues, '$."id_register"', NEW.`id_register`);
  END IF;
  IF NOT (OLD.`trip_id` <=> NEW.`trip_id`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."trip_id"', OLD.`trip_id`);
    SET v_despues = JSON_INSERT(v_despues, '$."trip_id"', NEW.`trip_id`);
  END IF;
  IF NOT (OLD.`url_pdf` <=> NEW.`url_pdf`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."url_pdf"', OLD.`url_pdf`);
    SET v_despues = JSON_INSERT(v_despues, '$."url_pdf"', NEW.`url_pdf`);
  END IF;
  IF NOT (OLD.`fecha` <=> NEW.`fecha`) THEN
    SET v_antes = JSON_INSERT(v_antes, '$."fecha"', OLD.`fecha`);
    SET v_despues = JSON_INSERT(v_despues, '$."fecha"', NEW.`fecha`);
  END IF;
  IF v_antes <> '{}' THEN
    INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'gastos_viaje_tickets', CONCAT_WS('-', NEW.`id`), 'U', v_antes, v_despues);
  END IF;
END;

-- bit_gastos_viaje_tickets_del
CREATE TRIGGER `bit_gastos_viaje_tickets_del` AFTER DELETE ON `gastos_viaje_tickets` FOR EACH ROW
BEGIN
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
  INSERT INTO bitacora_cambios (peticion, fecha_utc, usuario_id, tabla, registro_id, operacion, antes, despues) VALUES (@ima_peticion, UTC_TIMESTAMP(), @ima_usuario, 'gastos_viaje_tickets', CONCAT_WS('-', OLD.`id`), 'D', JSON_OBJECT('id', OLD.`id`, 'id_register', OLD.`id_register`, 'trip_id', OLD.`trip_id`, 'url_pdf', OLD.`url_pdf`, 'fecha', OLD.`fecha`), NULL);
END;

