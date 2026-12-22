# features/trip-edit

El editor de viaje que comparten la edición normal y la completa: etapas, paradas, documentos y facturas.

## Contenido

- `escaneo/model/coincidencia.js` — `LADO_ESCANEO`, `CAMPOS_DE_ETAPA`, `bodegaParecida`, `paradaDelLado`, `camposPropuestos`, `valoresMarcados`, `cambiosDeEtapa`
- `escaneo/model/documentoCarga.js` — `agruparRenglones`, `leerFecha`, `leerHora`, `combinarParadas`, `interpretarDocumentoCarga`, `puntaje`
- `escaneo/model/ocr.js` — `leerDocumentoCarga`
- `escaneo/ui/ModalLeerDocumento.jsx` — `ModalLeerDocumento`
- `model/modos.js` — `MODO_EDICION`, `AJUSTES_MODO`, `ajustesDe`, `DOCUMENTOS_SIN_VENCIMIENTO`, `pideVencimiento`, `ESTADOS_FACTURABLES`, `admiteFacturas`, `estadoPorCi`
- `model/useEnlaceTransnacional.js` — `useEnlaceTransnacional`
- `ui/EditTripHeader.jsx` — `EditTripHeader`
- `ui/EditorViaje.jsx` — `EditorViaje`
- `ui/GeneralTripInfo.jsx` — `GeneralTripInfo`
- `ui/GeneralTripInfoComplete.jsx` — `GeneralTripInfoComplete`
- `ui/InvoiceModal.jsx` — `InvoiceModal`
- `ui/InvoicePreview.jsx` — `InvoicePreview`
- `ui/ModalsContainer.jsx` — `ModalsContainer`
- `ui/ResumenRutaViaje.jsx` — `ResumenRutaViaje`
- `ui/StageCard.jsx` — `StageCard`
- `ui/StageList.jsx` — `StageList`

## Cómo funciona

- Lo que cambia entre los dos modos de edición está en un descriptor (`AJUSTES_MODO`).
- Una etapa de cruce pasa de In Coming a In Transit al capturarle el CI (`estadoPorCi`).
- Solo se pueden generar facturas en ciertos estados del viaje (`ESTADOS_FACTURABLES`).

- En la edición normal, un viaje completado muestra el resumen de su ruta según Wialon: mapa, distancia y tramos (`ResumenRutaViaje`).

## Pendiente

- `EditorViaje.jsx` pasa de 550 líneas.

## Quién lo usa

`pages/viajes`
