# entities/maintenance-point

El flujo de Reparaciones: los puntos que el operador reporta en la inspección final, su destino y las reparaciones que esperan orden.

## Contenido

- `api/puntos.js` — `LLAVE_MANTENIMIENTO`, `llaveInspecciones`, `llavePuntos`, `llavePendientes`, `obtenerInspeccionesMtto`, `LLAVE_SIN_FALLAS`, `obtenerInspeccionesSinFallas`, `LLAVE_SIN_INSPECCION`… (42)
- `model/punto.js` — `UNIDAD`, `ESTATUS_PUNTO`, `ETIQUETA_ESTATUS`, `ESTATUS_LADO`, `RUBROS`, `esPuntoSinFalla`, `esquemaInspeccionMtto`, `esquemaRenglonReporte`… (25)

Pruebas: `punto.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `mtto.php` | `getInspecciones` | `obtenerInspeccionesMtto()` |
| `mtto.php` | `getPuntos` | `obtenerPuntos()` |
| `mtto.php` | `getPendientes` | `obtenerPendientes()` |
| `formularios.php` | `All_CL_Final` | `obtenerNomenclaturas()` |
| `mtto.php` | `resolverPuntos` | `resolverPuntos()` |
| `mtto.php` | `descartarPendientes` | `descartarPendientes()` |
| `mtto.php` | `crearPendiente` (con `clave_envio` opcional) | `crearPendiente()` |
| `mtto.php` | `completarLado` | `completarLado()` |
| `mtto.php` | `crearOrden` (con `clave_envio` opcional) | `crearOrden()` |
| `mtto.php` | `getSuscriptoresInspeccion` | `obtenerSuscriptoresInspeccion()` |
| `mtto.php` | `getDisponiblesInspeccion` | `obtenerDisponiblesInspeccion()` |
| `mtto.php` | `suscribirInspeccion` | `suscribirInspeccion()` |
| `mtto.php` | `desuscribirInspeccion` | `desuscribirInspeccion()` |
| `mtto.php` | `getSinFallas` | `obtenerInspeccionesSinFallas()` |
| `mtto.php` | `getSinInspeccion` | `obtenerViajesSinInspeccion()` |
| `mtto.php` | `actualizarPendiente` | `actualizarPendiente()` |
| `mtto.php` | `getOrdenesDeGastos` | `obtenerOrdenesDeGastos()` |

## Reglas de negocio

- Cada punto tiene estado: sin resolver, en pendientes, con orden o descartado. **Un lado no se puede cerrar mientras quede un punto sin resolver**; el servidor lo vuelve a comprobar (`completarLado`).
- Una inspección se trabaja por dos lados, camión y caja: el rubro Remolque es de la caja y los otros cinco del camión (`RUBROS`).
- La campana avisa cada inspección por lado: camión y caja son dos avisos aunque vengan del mismo viaje. Entran las abiertas y las cerradas de los últimos 14 días (`avisosDeInspecciones`). Solo los ve quien está en `mtto_notif_suscriptores` (`useRecibeAvisoInspeccion`).
- Lo que el operador escribe cuando no hay falla («ok», «bien»…) se esconde: eran 64 de 145 renglones en producción (`esPuntoSinFalla`).
- Un punto resuelto se sigue viendo —tachado si se descartó— pero no se puede volver a mandar.
- Las pendientes descartadas siguen llegando en `getPendientes`, con su estatus: se muestran tachadas y no cuentan como vigentes (`esDescartada`, `reparacionesVigentes`).
- El ícono de Mantenimientos del menú cuenta las inspecciones sin cerrar de cada lado (`contarPorAtender`), con la misma caché que la pestaña de inspecciones.
- Las pendientes se agrupan por unidad porque la orden se levanta por unidad (`agruparPorUnidad`).
- La nomenclatura del viaje sale de `All_CL_Final`, no de `trips`: la arma un procedimiento del servidor.
- Resolver un punto mueve inspecciones, puntos y pendientes a la vez; por eso todo cuelga de una llave raíz (`LLAVE_MANTENIMIENTO`).

## Quién lo usa

`app/layout`, `entities/service-order`, `features/maintenance`, `features/notifications`
