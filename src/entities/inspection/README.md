# entities/inspection

Las inspecciones operativas hechas a un camión en ruta, con sus violaciones, sus multas y sus documentos.

## Contenido

- `api/inspeccionFinal.js` — `obtenerInspeccionesFinales`, `obtenerHallazgosFinales`, `finalizarInspeccion`
- `api/inspecciones.js` — `obtenerInspecciones`, `obtenerCamiones`, `buscarViajes`, `obtenerDescripciones`, `guardarInspeccion`, `eliminarDocumento`
- `model/inspeccion.js` — `esquemaReporte`, `esquemaInspeccion`, `sinMulta`, `cuentaViolaciones`, `totalCuadra`, `normalizarInspecciones`

Pruebas: `inspeccion.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `inspecciones.php` | `getAll` | `obtenerInspecciones()` |
| `inspecciones.php` | `save` (con `clave_envio` opcional) | `guardarInspeccion()` |
| `inspecciones.php` | `get_descriptions` | `obtenerDescripciones()` |
| `inspecciones.php` | `delete_doc` | `eliminarDocumento()` |
| `formularios.php` | `All_CL_Final` | `obtenerInspeccionesFinales()` |
| `formularios.php` | `collapse_CL_Final` | `obtenerHallazgosFinales()` |
| `formularios.php` | `U_CL_Final` | `finalizarInspeccion()` |
| `inspecciones.php` | `get_trucks` | `obtenerCamiones()` |
| `inspecciones.php` | `get_trips` | `buscarViajes()` |

## Reglas de negocio

- La multa se divide en lo que paga IMA y lo que paga el conductor; el `total` lo calcula el backend y aquí solo se comprueba que cuadre (`totalCuadra`).
- Los reportes llegan ya parseados en `reportes`; `reportes_json` es lo mismo como texto y no se toca.

## Quién lo usa

`features/inspections`, `pages/mantenimientos`
