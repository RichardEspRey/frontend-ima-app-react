# features/safety

La revisión de documentos de los viajes cerrados: libro electrónico, reporte diesel y reporte PC Miller, con su subida.

## Contenido

- `model/useCumplimientoViajes.js` — `VISTA_CUMPLIMIENTO`, `useCumplimientoViajes`
- `ui/DocPreviewModal.jsx` — `DocPreviewModal`
- `ui/DocumentCell.jsx` — `DocumentCell`
- `ui/FiltroCumplimiento.jsx` — `FiltroCumplimiento`
- `ui/ModalDocumentoSafety.jsx` — `ModalDocumentoSafety`
- `ui/PCMillerModal.jsx` — `PCMillerModal`
- `ui/TablaCumplimiento.jsx` — `TablaCumplimiento`

## Cómo funciona

- `useCumplimientoViajes` es el controlador: la consulta de `entities/safety`, la búsqueda, qué lista se ve (pendientes o completos), el conteo de faltantes y qué documento está abierto.
- `TablaCumplimiento` pinta los viajes sobre `DataTable`, de 50 en 50, y valida el archivo elegido por su contenido antes de abrir el modal (`archivoDelEvento`).
- `ModalDocumentoSafety` abre el de PC Miller, que además lee el reporte, o la vista previa para los otros dos. Al subir o borrar, invalida la consulta en vez de volver a pedirla a mano.

## Pendiente

- `PCMillerModal` lee el PDF y guarda en el mismo componente; falta un controlador.

## Quién lo usa

`pages/safety`
