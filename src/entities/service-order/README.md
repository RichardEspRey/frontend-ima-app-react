# entities/service-order

Las órdenes de servicio del taller con sus servicios anidados.

## Contenido

- `api/ordenes.js` — `LLAVE_ORDENES`, `obtenerOrdenes`, `obtenerOrden`, `obtenerOrigenesServicio`, `actualizarOrden`, `eliminarOrden`, `obtenerCamionesDeOrden`, `cambiarEstatusServicio`… (14)
- `api/useFetchRepairTypes.js` — `useFetchRepairTypes`
- `model/orden.js` — `ESTATUS_ORDEN`, `esquemaServicio`, `esquemaOrden`, `DETALLE_MANO_DE_OBRA`, `esquemaDetalleCompleto`, `esquemaServicioCompleto`, `esquemaOrdenCompleta`, `origenDeServicio`… (22)

Pruebas: `filtrosOrdenes.test.js`, `orden.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `service_order.php` | `getAllOrdersWithDetails` | `obtenerOrdenes()` |
| `mtto.php` | `getOrden` | `obtenerOrden()` |
| `service_order.php` | `UpdateOrder` | `actualizarOrden()` |
| `mtto.php` | `eliminarOrden` | `eliminarOrden()` |
| `service_order.php` | `getTrucks` | `obtenerCamionesDeOrden()` |
| `service_order.php` | `updateDetailStatus` | `cambiarEstatusServicio()` |
| `mtto.php` | `getOrigenesServicio` | `obtenerOrigenesServicio()` |
| `service_order.php` | `AltaOrden` (con `clave_envio` opcional) | `crearOrdenServicio()` |

## Reglas de negocio

- Estados de orden y de servicio: Abierta, Pendiente, Completado (los tres únicos, verificados contra la API).
- Una orden es de un camión o de una caja, nunca de las dos. `nombreUnidad` es lo que se filtra y `etiquetaUnidad` lo que se muestra («Caja 102»).
- Una orden sin servicios **no** cuenta como completa (`todoCompletado`).
- `tipo_cambio` llega nulo cuando la orden es en pesos.
- Para editar, la orden sale de `mtto.php · getOrden`, que trae el origen de cada servicio y la categoría y el gasto de cada concepto; `getOrderById` no los trae.
- Eliminar una orden regresa sus reparaciones a pendientes; el gasto se queda y el inventario de órdenes viejas no se regresa. Por eso `useEliminarOrden` también invalida el flujo de Reparaciones.

- La orden también puede nacer de un gasto de Mantenimiento (`model/desdeGasto.js`). Cada pendiente queda resuelta (`punto_id`) o sigue abierta con lo que falta (`pendiente_sigue`). Los importes van en la moneda del ticket y sin tipo de cambio.

## Quién lo usa

`features/expense-manager`, `features/service-order`, `pages/mantenimientos`
