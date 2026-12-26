# entities/roadside-repair

Las reparaciones en ruta: averías atendidas durante un viaje, con su costo y sus comprobantes.

## Contenido

- `api/reparaciones.js` — `obtenerReparaciones`, `obtenerCamiones`, `buscarViajes`, `guardarReparacion`, `eliminarDocumento`
- `model/reparacion.js` — `esquemaDocumento`, `esquemaReparacion`, `fechaRelevante`, `totalCuadra`, `tieneDocumentos`, `normalizarReparaciones`

Pruebas: `reparacion.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `roadside_repairs.php` | `getAll` | `obtenerReparaciones()` |
| `roadside_repairs.php` | `save` (con `clave_envio` opcional) | `guardarReparacion()` |
| `roadside_repairs.php` | `delete_doc` | `eliminarDocumento()` |
| `roadside_repairs.php` | `get_trucks` | `obtenerCamiones()` |
| `roadside_repairs.php` | `get_trips` | `buscarViajes()` |

## Reglas de negocio

- `fecha_suceso` es cuándo ocurrió la avería y `fecha_registro` cuándo se capturó. `fecha_suceso` solo viaja si trae valor, para que un cliente que no la manda —la app móvil— no la borre.
- El total lo calcula el backend; aquí solo se detecta si no cuadra.

## Quién lo usa

`features/inspections`
