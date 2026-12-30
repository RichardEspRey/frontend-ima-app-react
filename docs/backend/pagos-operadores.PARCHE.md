# Pagos que el operador no veía

`formularios.php` y `Mobile.php`, entregados el 2026-12-29. Parten de producción (108,921 y 32,677 bytes).

- `update_ticket_pago`: guarda la fecha del pago, no toca lo ya pagado y acepta `driver_id` (opcional; sin él marca el viaje completo).
- `get_mis_pagos`: 90 días en lugar de 3, del más reciente al más viejo.
- `get_ticket_pago` de `Mobile.php`: el recibo es el de `id_user`; un pago por trayecto da su monto fijo.
- `send_push`: el teléfono sale de `Users_credentials`.
