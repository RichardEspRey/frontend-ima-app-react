# features/llantas

El control de llantas: la tabla de unidades, el dibujo de sus ejes y el registro de un cambio.

## Contenido

- `model/useLlantas.js` — `useLlantas`
- `ui/EsquemaLlantas.jsx` — `EsquemaLlantas`
- `ui/ModalEsquemaLlantas.jsx` — `ModalEsquemaLlantas`
- `ui/TablaLlantas.jsx` — `TablaLlantas`

## Cómo funciona

- `useLlantas` es el controlador: la consulta, el registro, la pestaña y la unidad abierta.
- El registro pasa por `useGuardadoUnico`: un doble clic no manda dos cambios.
- El modal tiene dos pasos: elegir en el dibujo qué se cambió y luego la fecha, marca y proveedor.

## Quién lo usa

`pages/mantenimientos`
