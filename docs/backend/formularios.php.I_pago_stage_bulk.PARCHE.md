# formularios.php · I_pago_stage_bulk — fecha real del pago

Entregado el 2026-11-28 en `../subir-ventas-fecha-pago-2026-11-28/` (archivo completo y la copia
`formularios.ANTERIOR.php` bajada de producción ese día).

## Qué cambia

1. Cada item acepta un campo opcional `fecha_pago` (`AAAA-MM-DD`). Si viene mal formado responde
   `status: error`; si el item no queda en status 3 se ignora.
2. `fecha_pago_final` al guardar con status 3: si viene `fecha_pago`, esa fecha con la hora de
   `fecha_inicio_cobro` (o 12:00:00 si no hay), para que los días de crédito salgan exactos; si no
   viene, `NOW()` como antes.
3. Con status distinto de 3 sigue quedando en `NULL`.

**Retrocompatible:** la respuesta no cambia, y quien no manda `fecha_pago` (app móvil, versiones
instaladas) obtiene exactamente lo de antes. Se conserva el detalle viejo de que volver a guardar una
etapa ya verde le pone otra vez la hora del momento; no se tocó a propósito.

## Probar después de subirlo

Solo lectura: `All_finanzas` y revisar `fecha_pago_final` de la etapa que se marcó en la app.
