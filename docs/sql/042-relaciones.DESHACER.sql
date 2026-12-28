-- Deshace 042. Tampoco cambia datos. Un solo envio.
ALTER TABLE diesel
  DROP FOREIGN KEY fk_diesel_trip_id,
  DROP FOREIGN KEY fk_diesel_driver_id;
ALTER TABLE diesel
  DROP INDEX fk_diesel_trip_id,
  DROP INDEX fk_diesel_driver_id;
ALTER TABLE gastos_viaje
  DROP FOREIGN KEY fk_gastos_viaje_trip_id,
  DROP FOREIGN KEY fk_gastos_viaje_driver_id;
ALTER TABLE gastos_viaje
  DROP INDEX fk_gastos_viaje_trip_id,
  DROP INDEX fk_gastos_viaje_driver_id;
ALTER TABLE caja_trips_status
  DROP FOREIGN KEY fk_caja_trips_status_trip_id;
ALTER TABLE caja_trips_status
  DROP INDEX fk_caja_trips_status_trip_id;
ALTER TABLE servicios_orden
  DROP FOREIGN KEY fk_servicios_orden_id_orden;
ALTER TABLE servicios_orden
  DROP INDEX fk_servicios_orden_id_orden;
ALTER TABLE orden_servicio_detalles
  DROP FOREIGN KEY fk_orden_servicio_detalles_id_servicio,
  DROP FOREIGN KEY fk_orden_servicio_detalles_id_articulo;
ALTER TABLE orden_servicio_detalles
  DROP INDEX fk_orden_servicio_detalles_id_servicio,
  DROP INDEX fk_orden_servicio_detalles_id_articulo;
ALTER TABLE trip_stage_invoices
  DROP FOREIGN KEY fk_trip_stage_invoices_stage_id;
ALTER TABLE trip_stage_invoices
  DROP INDEX fk_trip_stage_invoices_stage_id;
