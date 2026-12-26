-- 041 · Guardados que no se duplican
--
-- Una fila por cada registro que la app mandó con `clave_envio`. Si la misma clave llega
-- otra vez (se cortó la red, un segundo clic), el servidor devuelve lo que ya guardó en
-- lugar de guardarlo de nuevo. La usa `envio_unico.php`; por ahora, solo el alta de gastos.
--
-- Un solo envío. No toca ninguna tabla existente y se puede correr más de una vez.
-- Las versiones anteriores de la app y la móvil no mandan clave y no escriben aquí.
-- Para deshacer: DROP TABLE `envios_unicos`; los gastos se siguen guardando como antes.

CREATE TABLE IF NOT EXISTS `envios_unicos` (
  `clave`       VARCHAR(64) NOT NULL COMMENT 'La genera la app al abrir el formulario',
  `operacion`   VARCHAR(40) NOT NULL COMMENT 'gasto',
  `huella`      CHAR(64)    NOT NULL COMMENT 'SHA-256 de lo enviado, para notar si cambió',
  `id_registro` INT(11)     DEFAULT NULL COMMENT 'El registro que se creó',
  `creado_en`   DATETIME    NOT NULL COMMENT 'UTC',
  PRIMARY KEY (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=ascii COLLATE=ascii_bin;

-- Comprobación: SHOW CREATE TABLE envios_unicos;
