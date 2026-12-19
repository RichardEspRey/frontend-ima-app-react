# features/historial

`HistorialDialog`: la ventana «Historial · …» que abren el Administrador gastos, el
Administrador de viajes y Conductores. Pide `bitacora.php` → `historial` con
`entities/audit` (`useHistorial`) y pinta los cambios agrupados por día, con quién y el antes →
después de cada campo. Solo la abre quien tiene `bitacora_ver` (`PERMISO_HISTORIAL`).
