# features/dispatch

La creación y edición de viajes desde despacho: la configuración común (país, año, número y cruce) y los formularios por país.

## Contenido

- `model/variantes.js` — `VARIANTES_FORMULARIO`, `faltanteDeEtapas`
- `ui/FormulariosViaje.jsx` — `FormulariosViaje`
- `ui/PanelConfiguracionViaje.jsx` — `PanelConfiguracionViaje`
- `ui/formulario/DocButton.jsx` — `DocButton`
- `ui/formulario/EtapaConCarga.jsx` — `EtapaConCarga`
- `ui/formulario/FormularioViaje.jsx` — `FormularioViaje`
- `ui/formulario/StopsSection.jsx` — `StopsSection`
- `ui/formulario/TripResources.jsx` — `TripResources`
- `ui/formulario/TripStageItem.jsx` — `TripStageItem`

## Cómo funciona

- `PanelConfiguracionViaje` es el mismo para crear y para editar.
- Hay **un solo formulario** (`FormularioViaje`) para el cruce, el viaje normal de EUA y el de México. En qué cambia cada uno —documentos, textos, tipo de etapa, si exige la ruta en vacío— está en `VARIANTES_FORMULARIO` (`model/variantes.js`).
- `FormulariosViaje` elige la variante según el país y la pestaña, y la usa como `key`: cambiar de pestaña empieza un formulario limpio.
- El gasto de un DTOPS lo compone la página con `features/gasto-dtops`; el formulario solo avisa que se subió (`onDocumentoSubido`).

## Pendiente

- `FormularioViaje` maneja su estado con `useState`; falta bajarlo a un controlador.

## Quién lo usa

`pages/dispatch`
