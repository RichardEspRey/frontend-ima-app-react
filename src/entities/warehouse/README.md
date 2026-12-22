# entities/warehouse

Las bodegas de origen y destino de las etapas.

## Contenido

- `api/bodegas.js` — `obtenerBodegas`, `useBodegas`, `crearBodega`, `useCrearBodega`

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `warehouses.php` | `getWarehouses` | `obtenerBodegas()` |
| `warehouses.php` | `CreateWarehouse` | `crearBodega()` |

## Reglas de negocio

- Es un catálogo compartido y se puede dar de alta una bodega desde el propio selector del viaje.

## Quién lo usa

`features/dispatch`, `features/trip-edit`, `pages/dispatch`
