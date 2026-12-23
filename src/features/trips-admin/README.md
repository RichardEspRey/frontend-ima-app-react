# features/trips-admin

El Administrador de viajes: la tabla de viajes por pestaña con sus filtros, la programación de viajes, el mapa de ruta y el status de caja al cerrar.

## Contenido

- `model/documentos.js` — `documentosFaltantesDeViaje`, `separarDocumentos`
- `model/useDocumentosDeEtapa.js` — `useDocumentosDeEtapa`
- `ui/FiltrosViajes.jsx` — `FiltrosViajes`
- `ui/MapaRutaCamion.jsx` — `MapaRutaCamion`
- `ui/ModalFinalizarViaje.jsx` — `ModalFinalizarViaje`
- `ui/ModalProgramacion.jsx` — `ModalProgramacion`
- `ui/ModalStatusCaja.jsx` — `ModalStatusCaja`
- `ui/StageEmptyCard.jsx` — `StageEmptyCard`
- `ui/StageNormalCard.jsx` — `StageNormalCard`
- `ui/StageUpcomingCard.jsx` — `StageUpcomingCard`
- `ui/TablaProgramaciones.jsx` — `TablaProgramaciones`
- `ui/TablaViajes.jsx` — `TablaViajes`
- `ui/TripExpandedDetails.jsx` — `TripExpandedDetails`
- `ui/TripRow.jsx` — `TripRow`
- `ui/TripStatusIndicator.jsx` — `getStatusColor`, `getStatusTonos`, `StatusIndicator`
- `ui/piezasEtapa.jsx` — `formatTime`, `Direccion`, `BlFirmado`, `TarjetaEtapa`, `Recorrido`, `Comentarios`, `Documentos`

## Cómo funciona

- Las pestañas, los filtros y las acciones son reglas de `entities/trip` y `entities/schedule`.
- `ModalStatusCaja` pregunta el status de la caja antes de marcar un viaje como Almost Over; con caja externa no se abre.
- `ModalFinalizarViaje` pide la fecha de inicio y la final antes de finalizar un viaje.
- Los filtros sobreviven a la navegación en `entities/trip` (`useViajesFiltrosStore`).

## Pendiente

- `pages/viajes/AdminViajesPage.jsx` pasa de 640 líneas: la lógica debería bajar a un controlador de esta feature.

## Quién lo usa

`pages/viajes`
