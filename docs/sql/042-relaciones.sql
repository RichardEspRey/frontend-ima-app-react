-- 042 - Relaciones entre tablas. No cambia ningun dato.
-- Se manda en phpMyAdmin (pestana SQL) por envios separados, en orden.

-- ENVIO 1. Solo lee. Todos los renglones deben decir 0. Si alguno no, detenerse.
SELECT 'diesel.trip_id' AS relacion, COUNT(*) AS sueltos FROM diesel h LEFT JOIN trips p ON p.trip_id = h.trip_id WHERE h.trip_id IS NOT NULL AND p.trip_id IS NULL
UNION ALL SELECT 'diesel.driver_id' AS relacion, COUNT(*) AS sueltos FROM diesel h LEFT JOIN drivers p ON p.driver_id = h.driver_id WHERE h.driver_id IS NOT NULL AND p.driver_id IS NULL
UNION ALL SELECT 'gastos_viaje.trip_id' AS relacion, COUNT(*) AS sueltos FROM gastos_viaje h LEFT JOIN trips p ON p.trip_id = h.trip_id WHERE h.trip_id IS NOT NULL AND p.trip_id IS NULL
UNION ALL SELECT 'gastos_viaje.driver_id' AS relacion, COUNT(*) AS sueltos FROM gastos_viaje h LEFT JOIN drivers p ON p.driver_id = h.driver_id WHERE h.driver_id IS NOT NULL AND p.driver_id IS NULL
UNION ALL SELECT 'caja_trips_status.trip_id' AS relacion, COUNT(*) AS sueltos FROM caja_trips_status h LEFT JOIN trips p ON p.trip_id = h.trip_id WHERE h.trip_id IS NOT NULL AND p.trip_id IS NULL
UNION ALL SELECT 'servicios_orden.id_orden' AS relacion, COUNT(*) AS sueltos FROM servicios_orden h LEFT JOIN ordenes_servicio p ON p.id_orden = h.id_orden WHERE h.id_orden IS NOT NULL AND p.id_orden IS NULL
UNION ALL SELECT 'orden_servicio_detalles.id_servicio' AS relacion, COUNT(*) AS sueltos FROM orden_servicio_detalles h LEFT JOIN servicios_orden p ON p.id_servicio = h.id_servicio WHERE h.id_servicio IS NOT NULL AND p.id_servicio IS NULL
UNION ALL SELECT 'orden_servicio_detalles.id_articulo' AS relacion, COUNT(*) AS sueltos FROM orden_servicio_detalles h LEFT JOIN articulos_inventario p ON p.id_articulo = h.id_articulo WHERE h.id_articulo IS NOT NULL AND p.id_articulo IS NULL
UNION ALL SELECT 'trip_stage_invoices.stage_id' AS relacion, COUNT(*) AS sueltos FROM trip_stage_invoices h LEFT JOIN trip_stages p ON p.trip_stage_id = h.stage_id WHERE h.stage_id IS NOT NULL AND p.trip_stage_id IS NULL;

-- ENVIO 2. Permite que una factura quede sin etapa si la etapa se borra, como hoy.
ALTER TABLE trip_stage_invoices MODIFY stage_id INT(11) NULL;

-- ENVIO 3. Las relaciones.
ALTER TABLE diesel
  ADD CONSTRAINT fk_diesel_trip_id FOREIGN KEY (trip_id) REFERENCES trips (trip_id) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_diesel_driver_id FOREIGN KEY (driver_id) REFERENCES drivers (driver_id) ON DELETE SET NULL;
ALTER TABLE gastos_viaje
  ADD CONSTRAINT fk_gastos_viaje_trip_id FOREIGN KEY (trip_id) REFERENCES trips (trip_id) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_gastos_viaje_driver_id FOREIGN KEY (driver_id) REFERENCES drivers (driver_id) ON DELETE SET NULL;
ALTER TABLE caja_trips_status
  ADD CONSTRAINT fk_caja_trips_status_trip_id FOREIGN KEY (trip_id) REFERENCES trips (trip_id) ON DELETE CASCADE;
ALTER TABLE servicios_orden
  ADD CONSTRAINT fk_servicios_orden_id_orden FOREIGN KEY (id_orden) REFERENCES ordenes_servicio (id_orden) ON DELETE RESTRICT;
ALTER TABLE orden_servicio_detalles
  ADD CONSTRAINT fk_orden_servicio_detalles_id_servicio FOREIGN KEY (id_servicio) REFERENCES servicios_orden (id_servicio) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_orden_servicio_detalles_id_articulo FOREIGN KEY (id_articulo) REFERENCES articulos_inventario (id_articulo) ON DELETE SET NULL;
ALTER TABLE trip_stage_invoices
  ADD CONSTRAINT fk_trip_stage_invoices_stage_id FOREIGN KEY (stage_id) REFERENCES trip_stages (trip_stage_id) ON DELETE SET NULL;

-- ENVIO 4. Solo lee. Debe decir 9.
SELECT COUNT(*) AS relaciones FROM information_schema.referential_constraints
 WHERE constraint_schema = DATABASE() AND constraint_name IN ('fk_diesel_trip_id', 'fk_diesel_driver_id', 'fk_gastos_viaje_trip_id', 'fk_gastos_viaje_driver_id', 'fk_caja_trips_status_trip_id', 'fk_servicios_orden_id_orden', 'fk_orden_servicio_detalles_id_servicio', 'fk_orden_servicio_detalles_id_articulo', 'fk_trip_stage_invoices_stage_id');
