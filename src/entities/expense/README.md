# entities/expense

Los gastos: los generales de Expense Manager (`save_expense.php`), los de viaje y el diesel que llegan del móvil (`formularios.php`), y el gasto que nace de un DTOPS.

## Contenido

- `api/formularios.js` — `llaveResumen`, `llaveRegistros`, `llaveRegistro`, `obtenerResumen`, `obtenerRegistros`, `obtenerRegistro`, `obtenerTickets`, `subirEvidencias`… (22)
- `api/gastos.js` — `LLAVE_GASTOS`, `llaveGasto`, `obtenerGastos`, `obtenerGasto`, `crearGasto`, `actualizarGasto`, `obtenerCatalogo`, `CATALOGO_GASTOS`… (13)
- `api/solicitudes.js` — `LLAVE_SOLICITUDES`, `obtenerIdsConSolicitud`, `solicitarEliminacion`, `listarSolicitudes`, `misSolicitudes`, `resolverSolicitud`, `aprobarSolicitud`, `useIdsConSolicitud`… (9)
- `api/useFetchCategories.js` — `useFetchCategories`
- `api/useFetchExchangeRate.js` — `useFetchExchangeRate`
- `api/useFetchExpenseTypes.js` — `useFetchExpenseTypes`
- `api/useFetchInventoryItems.js` — `useFetchInventoryItems`
- `api/useFetchSubcategories.js` — `useFetchSubcategories`
- `model/dtops.js` — `MONTOS_DTOPS`, `DOCUMENTO_DTOPS`, `SUBCATEGORIA_DTOPS`, `PAIS_DTOPS`, `MONEDA_DTOPS`, `resolverClasificacionDtops`, `requiereGastoDtops`, `montoDtopsValido`… (9)
- `model/evidencias.js` — `planDeEvidencias`, `textoDeCambios`
- `model/gastos.js` — `TODOS`, `renglonesDe`, `filtrarGastos`, `paisesDe`, `etiquetasDe`, `TIPO_GASTO_MANTENIMIENTO`, `faltaSubcategoria`, `categoriasDeTipo`… (11)
- `model/orden.js` — `ORDEN_ACCESSORS`, `ordenarGastos`
- `model/registros.js` — `PAIS_REGISTRO`, `PERIODO_FISCAL`, `periodosDe`, `textoDePeriodos`, `esquemaResumenViaje`, `identificadorViaje`, `filtrarResumen`, `totalDe`… (12)
- `model/solicitudes.js` — `LARGO_MINIMO_MOTIVO`, `LARGO_MAXIMO_MOTIVO`, `MOTIVOS_SUGERIDOS`, `validarMotivo`, `resumenDeGasto`
- `model/tipos.js` — `TIPO_REGISTRO`, `CAMPO_RESPUESTA`, `CATALOGO_REGISTRO`, `descriptorDe`
- `model/useGastosFiltrosStore.js` — `useGastosFiltrosStore`
- `model/valores.js` — `esGastoMXN`, `totalDeDetalles`, `totalUSD`, `totalMXN`, `tipoGastoPrincipal`, `SIN_TIPO`, `montoTotalEnMonedaDelPais`, `repartirPorTipo`

Pruebas: `dtops.test.js`, `evidencias.test.js`, `evidenciasApi.test.js`, `gastos.test.js`, `orden.test.js`, `registros.test.js`, `solicitudes.test.js`, `useGastosFiltrosStore.test.js`, `valores.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `formularios.php` | `getAll_gastos` / `getAll_diesel` | `obtenerResumen()` |
| `formularios.php` | `get_registers_gasto` / `get_registers_diesel` | `obtenerRegistros()` |
| `formularios.php` | `get_gasto` / `get_diesel` | `obtenerRegistro()` |
| `formularios.php` | `getTickets` | `obtenerTickets()` |
| `formularios.php` | `edit_gasto` / `edit_diesel` | `guardarRegistro()` |
| `formularios.php` | `delete_gasto` / `delete_diesel` | `eliminarRegistro()` |
| `formularios.php` | `add_manual_diesel` (con `clave_envio` opcional) | `crearRegistroManual()` |
| `formularios.php` | `set_diesel_usar_fleetone` | `cambiarFuenteMargen()` |
| `save_expense.php` | `getAllGastos` | `obtenerGastos()` |
| `save_expense.php` | `getGastoById` | `obtenerGasto()` |
| `save_expense.php` | `Alta` | `crearGasto()` |
| `save_expense.php` | `updateExpense` | `actualizarGasto()` |
| `save_expense.php` | `—` | `obtenerCatalogo()` |
| `formularios.php` | `tickets` | `subirEvidencias()` |
| `formularios.php` | `delete_ticket` | `quitarEvidencias()` |
| `save_expense.php` | `deleteExpense` | `borrarGasto()` |
| `solicitudes_gastos.php` | `pendientes_ids` | `obtenerIdsConSolicitud()` |
| `solicitudes_gastos.php` | `crear` | `solicitarEliminacion()` |
| `solicitudes_gastos.php` | `listar` | `listarSolicitudes()` |
| `solicitudes_gastos.php` | `mias` | `misSolicitudes()` |
| `solicitudes_gastos.php` | `resolver` | `resolverSolicitud()` |

## Reglas de negocio

- Todo gasto se guarda convertido a dólares en `monto_total`. Si viene en cero, el total sale de la suma de los renglones (`totalUSD`).
- Un gasto capturado en México trae en `cantidad_original` los pesos que se pagaron de verdad, y esa cifra manda; uno en dólares se convierte con el tipo de cambio y se marca como convertido (`totalMXN`).
- Un gasto de varios renglones entra en un filtro si **cualquiera** de sus renglones coincide.
- El tipo con el que se identifica un gasto de varios renglones es el del **último** renglón: es el criterio con el que la gente ya leía la tabla.
- `formularios.php` usa tres claves distintas según la operación: las listas vienen en `id`, un registro suelto en `row` y solo los tickets en `data` (`CAMPO_RESPUESTA`).
- Cada carga de diesel elige si Margen toma su Fleet One o su Total; la que nunca se movió cuenta como Fleet One (`usaFleetone`). Se guarda en la tabla `diesel_fuente_margen`, no en `diesel`.
- Gasto y diesel son la misma pantalla tres veces; lo que cambia entre ellos está en un descriptor (`TIPO_REGISTRO`, `CATALOGO_REGISTRO`).
- Los renglones de Mantenimiento capturados a mano llevan subcategoría: el servidor los manda al inventario y truena sin ella (`faltaSubcategoria`). Los que nacen de una orden de Reparaciones se quedan en categoría.
- Un DTOPS genera gasto solo si es el documento de la etapa (no de una parada), es un archivo nuevo y el viaje es de EUA. El gasto queda en EUA, en dólares y con un renglón (`construirGastoDtops`).

## Quién lo usa

`features/expense-manager`, `features/expenses`, `features/gasto-dtops`, `features/maintenance`, `features/notifications`, `features/ticket-pago`, `pages/finanzas`, `pages/gastos`, `pages/mantenimientos`
