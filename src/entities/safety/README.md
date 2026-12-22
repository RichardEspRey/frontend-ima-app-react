# entities/safety

El cumplimiento documental de los viajes: libro electrónico, reporte diesel y reporte PC Miller.

## Contenido

- `api/cumplimiento.js` — `LLAVE_SAFETY`, `obtenerViajesSafety`, `useViajesSafety`
- `api/documentos.js` — `subirDocumentoSafety`, `eliminarDocumentoSafety`
- `model/cumplimiento.js` — `DOCUMENTOS_REQUERIDOS`, `NOMBRE_DOCUMENTO`, `esquemaViajeSafety`, `tieneDocumento`, `documentosFaltantes`, `cumplimientoCompleto`, `separarPorCumplimiento`, `contarFaltantes`… (10)

Pruebas: `cumplimiento.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `safety.php` | `get_safety_trips` | `obtenerViajesSafety()` |
| `safety.php` | `upload_doc` | `subirDocumentoSafety()` |
| `safety.php` | `delete_doc` | `eliminarDocumentoSafety()` |

## Reglas de negocio

- Cada documento llega como URL o como `null`; `null` significa que falta, no que haya error.
- `separarPorCumplimiento` alimenta las pestañas de la pantalla y `contarFaltantes` los contadores de cada columna.
- La búsqueda encuentra por cualquier parte del número del viaje, sin importar mayúsculas (`filtrarPorNumero`).

## Quién lo usa

`features/notifications`, `features/safety`
