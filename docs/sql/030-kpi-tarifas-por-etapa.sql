-- 030 · KPI «Ingresos por tarifa»: cada etapa en su propio mes
--
-- Desde el kpis.php del 2026-12-16 este KPI ya no fecha el viaje completo sino cada etapa
-- con carga: 'regreso' pasa a ser la fecha de entrega de la etapa y 'salida' la de carga.
-- Cuentan las etapas ya entregadas aunque el viaje siga abierto. Solo cambia el texto que
-- se ve en el Gestor de KPIs; `base_fecha` se queda como está ('regreso' = entrega).
--
-- `kpis` no tiene triggers de la bitácora. Un solo envío; no borra nada.

UPDATE `kpis`
   SET `descripcion` = 'Suma de la tarifa (rate) de las etapas que no son Empty Mileage, cada una en el mes de su fecha de entrega o de carga. Cuentan las etapas ya entregadas aunque el viaje siga abierto.'
 WHERE `clave` = 'ingresos_tarifa';

-- Comprobación: SELECT clave, base_fecha, descripcion FROM kpis WHERE clave = 'ingresos_tarifa';
--               → 1 fila, base_fecha 'regreso', con la descripción nueva
