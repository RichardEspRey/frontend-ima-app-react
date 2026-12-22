# entities/finance

Finanzas de los viajes: lo que se cobra por etapa, los pagos pendientes a conductores y su tarifa por milla.

## Contenido

- `api/finanzas.js` — `LLAVE_FINANZAS`, `obtenerViajesFinanzas`, `useViajesFinanzas`, `obtenerFilasVentas`, `obtenerCompaniasVentas`, `registrarCobrosEtapas`, `obtenerCostosDeViajes`
- `api/pagosConductor.js` — `obtenerPagosConductores`, `marcarTicketPagado`, `avisarAConductor`, `obtenerTarifasConductor`, `guardarTarifasConductor`, `obtenerTicketPago`, `autorizarTicketPago`
- `api/trayectos.js` — `LLAVE_TRAYECTOS`, `obtenerTrayectos`, `obtenerDatosPagos`, `guardarTrayecto`, `crearTrayectosSinMonto`, `autorizarPagoPorTrayecto`, `useTrayectos`, `useDatosPagos`… (11)
- `model/cobranza.js` — `money`, `getTripStatusSummary`, `countCriticalStages`, `validateStage`, `buildPayloadItem`, `collectDirtyStages`
- `model/estatusCobro.js` — `PAYMENT_METHODS`, `STATUS_OPTIONS`
- `model/finanzas.js` — `METODOS_PAGO`, `ESTADO_COBRO`, `ETIQUETA_COBRO`, `ESTADO_PAGO_CONDUCTOR`, `esquemaEtapa`, `esquemaViajeFinanzas`, `esquemaPagoConductor`, `esquemaTarifaConductor`… (16)
- `model/margen.js` — `MESES_CORTOS`, `mesesMoviles`, `margenPorMes`, `estadoDeDestino`, `datosGoingUp`, `millasPracticasTotales`, `porMilla`, `valorMostrado`… (11)
- `model/trayectos.js` — `PAIS`, `PERMISO_PAGOS`, `paisesPermitidos`, `esquemaTrayecto`, `esquemaViajePago`, `esquemaAsignacionTrayecto`, `pesos`, `clavePago`… (12)
- `model/ventas.js` — `fechaDeFinalizacion`, `finalizacionDeViaje`, `fechaCorta`, `etapasQueCoinciden`, `recortarViaje`, `totalesDeVentas`, `pideFechaDePago`, `fechaDePagoValida`… (11)

Pruebas: `finanzas.test.js`, `margen.test.js`, `trayectos.test.js`, `ventas.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `formularios.php` | `All_finanzas` | `obtenerViajesFinanzas()` |
| `formularios.php` | `All_paymentDrivers` | `obtenerPagosConductores()` |
| `formularios.php` | `get_millasDriver` | `obtenerTarifasConductor()` |
| `formularios.php` | `I_update_millasDriverBulk` | `guardarTarifasConductor()` |
| `formularios.php` | `I_pago_stage_bulk` | `registrarCobrosEtapas()` |
| `pagos_mx.php` | `getTrayectos` | `obtenerTrayectos()` |
| `pagos_mx.php` | `getDatosPagos` | `obtenerDatosPagos()` |
| `pagos_mx.php` | `guardarTrayecto` | `guardarTrayecto()` |
| `pagos_mx.php` + `formularios.php` | `asignarTrayecto` + `send_ticket_pago` | `autorizarPagoPorTrayecto()` |
| `formularios.php` | `get_all_companies` | `obtenerCompaniasVentas()` |
| `trips.php` | `residuo_trip` | `obtenerCostosDeViajes()` |
| `formularios.php` | `update_ticket_pago` | `marcarTicketPagado()` |
| `Mobile.php` | `send_push` | `avisarAConductor()` |
| `formularios.php` | `get_ticket_pago` | `obtenerTicketPago()` |
| `formularios.php` | `send_ticket_pago` | `autorizarTicketPago()` |
| `pagos_mx.php` | `asignarTrayecto` | `autorizarPagoPorTrayecto()` |

## Reglas de negocio

- Los viajes mexicanos se pagan por trayecto, con un monto fijo en pesos del catálogo; los americanos, por milla (`sugerirTrayecto`, `autorizarPagoPorTrayecto`).
- El estado de cobro sigue el ciclo pendiente de cobrar → cobrada, pendiente de pago → cobrada, pendiente RTS → pagada. `null` cuenta como pendiente: hay viajes reales sin estado (`normalizarEstadoCobro`).
- Las etiquetas y colores de cada estado son los que la gente ya reconoce (`ETIQUETA_COBRO`).
- Las gráficas de Margen reparten los viajes por mes de **creación** y sacan los porcentajes de los totales del mes, no del promedio por viaje (`margenPorMes`).
- Broker y estado de Margen salen de la etapa **Going Up** (`travel_direction`); el estado se lee del destino escrito a mano. Las millas prácticas suman todas las etapas, vacías incluidas, y la vista por milla divide los montos entre ellas (`datosGoingUp`, `millasPracticasTotales`, `porMilla`).
- Los cobros y las tarifas se guardan en lote (`I_pago_stage_bulk`, `I_update_millasDriverBulk`).

## Quién lo usa

`features/fecha-de-pago`, `features/margen`, `features/pagos-mx`, `features/ventas`, `pages/finanzas`
