# entities/trip

Los viajes: la lista paginada con sus filtros, las acciones que cambian su estado, la edición con etapas, paradas y documentos, y el resumen financiero.

## Contenido

- `api/alta.js` — `etapasParaAlta`, `archivosParaAlta`, `crearViaje`, `generarInvoiceDeEtapa`
- `api/edicion.js` — `obtenerViajePorId`, `OP_GUARDADO`, `guardarViajeUpcoming`, `guardarInvoices`, `guardarViajeEditado`
- `api/espera.js` — los viajes guardados sin conexión: `ponerEnEspera`, `viajesEnEspera`, `enviarPendientes`, `juntarConServidor`, `abrirViaje`, `useViajeUpcoming`…
- `api/nomenclatura.js` — `llaveNomenclaturaViaje`, `useNomenclaturasDeViajes`
- `api/origenes.js` — `obtenerOrigenes`, `useOrigenes`
- `api/resumen.js` — `llaveResumenViaje`, `obtenerResumenViaje`, `useResumenViaje`
- `api/ruta.js` — `obtenerRutaViaje`, `useRutaViaje`
- `api/viajes.js` — `llaveViajes`, `ACCION_VIAJE`, `obtenerViajes`, `ejecutarAccionViaje`, `useViajes`, `useAccionViaje`
- `model/busqueda.js` — `DIGITOS_DE_VIAJE`, `numeroDeViaje`, `coincideViaje`
- `model/choques.js` — `MIO`, `SUYO`, `valorComparable`, `fusionarViaje`, `etapasPorEliminar`, `crearNombrador`, `resumenConservados`
- `model/documentos.js` — `nombreDocumento`, `nombreArchivo`, `tieneArchivo`, `documentosParaEditar`, `documentoAdjunto`, `vigenciaDocumento`
- `model/edicion.js` — `PREFIJO_ID_NUEVO`, `esNuevo`, `idParaGuardar`, `normalizarTipoDocumento`, `nombreDeArchivo`, `documentoDesdeApi`, `urlDeDocumento`, `documentoParaModal`… (17)
- `model/finalizacion.js` — `ahoraParaCampo`, `validarFechasFinalizacion`, `cuerpoFinalizacion`
- `model/formulario.js` — `initialBorderCrossingDocs`, `initialNormalTripDocs`, `NORMAL_TRIP_DOCS_BY_COUNTRY`, `normalizeDocType`, `TIPOS_DOCUMENTO_VIAJE`, `getDocumentUrl`
- `model/nomenclaturasGuardadas.js` — `leerNomenclaturas`, `guardarNomenclaturas`
- `model/pestanas.js` — `PESTANAS_VIAJES`, `PESTANA_PROGRAMACION`, `PESTANA_PROXIMOS`, `pestanasPermitidas`, `pestanaDeReemplazo`, `FILTROS_VIAJES`, `DIRECCION_TODAS`, `filtrosActivos`
- `model/resumen.js` — `totalesViaje`, `utilidadCuadra`, `utilidadNeta`, `etapasDeResumen`, `dieselDeResumen`, `gastosDeResumen`, `galonesDeResumen`
- `model/ruta.js` — `TIPO_PARADA`, `esquemaResumenRuta`, `esquemaParada`, `esquemaRutaViaje`, `contarParadas`, `duracionLegible`
- `model/statusCaja.js` — `STATUS_CAJA_POR_PAIS`, `statusCajaDe`, `statusCajaValido`, `registraStatusCaja`
- `model/useViajesFiltrosStore.js` — `useViajesFiltrosStore`
- `model/viaje.js` — `ESTADO_VIAJE`, `ESTADO_POR_OMISION`, `COLOR_ESTADO_VIAJE`, `colorEstadoViaje`, `TIPO_ETAPA`, `etiquetaTipoEtapa`, `nomenclaturaViaje`
- `model/viajeFormulario.js` — `plantillaDocumentos`, `viajeAFormulario`
- `ui/DialogoChoques.jsx` — `DialogoChoques`
- `ui/EmptyStage.jsx` — `EmptyStage`
- `ui/IconoArchivo.jsx` — `IconoArchivo`
- `ui/ListaDocumentos.jsx` — `ListaDocumentos`
- `ui/TripStatusIndicator.jsx` — `getStatusColor`, `getStatusTonos`, `StatusIndicator`
- `ui/ViajesEnEspera.jsx` — `ViajesEnEspera`
- `ui/useGuardarViaje.jsx` — `useGuardarViaje`
- `ui/useRevisarChoques.jsx` — `useRevisarChoques`
- `ui/VisorDocumentos.jsx` — `VisorDocumentos`

Pruebas: `busqueda.test.js`, `choques.test.js`, `documentos.test.js`, `edicion.test.js`, `espera.test.js`, `finalizacion.test.js`, `nomenclatura.test.js`, `nomenclaturasGuardadas.test.js`, `pestanas.test.js`, `resumen.test.js`, `ruta.test.js`, `statusCaja.test.js`, `useViajesFiltrosStore.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `new_trips.php` | `getById` | `obtenerViajePorId()` |
| `new_trips.php` | `UpdateUpcoming` / `Update` / `Update_complete` | `guardarViajeUpcoming()` |
| `update_invoices.php` | `update_invoices` | `guardarInvoices()` |
| `trips.php` | `trip_summary` | `obtenerResumenViaje()` |
| `new_tripsv2.php` | `getPaginated` | `obtenerViajes()` |
| `new_trips.php` / `new_tripsv2.php` | `—` | `ejecutarAccionViaje()` |
| `new_trips.php` | `getTripRoute` | `obtenerRutaViaje()` |
| `new_tripsv2.php` | `Alta` (con `clave_envio` opcional) | `crearViaje()` |
| `new_tripsv2.php` | `save_stage_invoice` | `generarInvoiceDeEtapa()` |
| `new_tripsv2.php` | `get_origenes` | `obtenerOrigenes()` |

## Reglas de negocio

- Estados: In Coming → In Transit → Almost Over → Completed, o Cancelled (`ESTADO_VIAJE`).
- Las etapas y paradas creadas en el navegador llevan un id provisional (`PREFIJO_ID_NUEVO`) y viajan como `null`: la base les asigna el suyo.
- Hay tres formas de guardar un viaje según la pantalla desde la que se edita (`OP_GUARDADO`).
- Al marcar Almost Over se pide el status de caja: Impo, Expo o Vacio; en EUA no existe Expo (`STATUS_CAJA_POR_PAIS`). Con caja externa no se pide: el viaje se marca directo (`registraStatusCaja`).
- Finalizar un viaje pide la fecha de inicio y la final; la final no puede ser futura y el inicio va antes (`validarFechasFinalizacion`). `FinalizeTrip` las recibe como `fecha_inicio` y `fecha_finalizacion`.
- Con esas fechas el servidor arma, con Wialon, la ruta que hizo la unidad (`getTripRoute`): el trazo GPS (`track`), los altos (`paradas`, de tipo parada o estacionamiento: `TIPO_PARADA`) y el `resumen` con salida, llegada y distancia. Un punto o un alto ilegible se descarta sin tirar la ruta.
- Las pestañas del administrador dependen de los permisos de cada quien, y si la elegida deja de estar permitida se cae a otra (`pestanasPermitidas`, `pestanaDeReemplazo`).
- La nomenclatura (`241-US-86T2-26`) se arma con `trip_number`, `country_code`, `transnational_number`T`movement_number` y `trip_year`; sin transnacional queda `163-US-26` (`nomenclaturaViaje`). Coincide con `All_CL_Final` en sus 261 viajes, que solo trae los que tienen inspección final.
- La utilidad que manda el backend se comprueba contra sus propios números (`utilidadCuadra`).

## Quién lo usa

`features/dispatch`, `features/notifications`, `features/trip-edit`, `features/trips-admin`, `pages/dispatch`, `pages/finanzas`, `pages/viajes`
