# features/surveys

El formulario de encuestas y el hook que lo pide antes de una acción.

## Contenido

- `ui/EncuestaDialog.jsx` — `EncuestaDialog`
- `model/useEncuestaEvento.jsx` — `useEncuestaEvento`
- `ui/DialogoCalificacion.jsx` — `DialogoCalificacion`: calificación, radar por categoría y las evaluaciones que la forman; tocar una punta muestra sus valores.

## Cómo funciona

- `pedirEncuesta({ evento, contextoId, titulo, textoConfirmar })` pregunta a `encuestas.php` qué encuestas tocan. Si la persona puede contestar alguna, abre el formulario y espera; devuelve un `RESULTADO_ENCUESTA`.
- `cancelada`: la acción no se hace. `guardada`: se hace sin otra confirmación. `pendiente` o `sin_encuesta`: como siempre (con `pendiente` se avisa que quedó en Encuestas).
- Si el servidor no responde, sigue como `sin_encuesta`: una falla de encuestas nunca frena una salida.
- El formulario pinta cualquier encuesta y escala, un bloque por calificado, con comentario opcional.

## Quién lo usa

- `pages/viajes/AdminViajesPage.jsx` — SALIDA (`viaje.salida`) y Marcar Almost Over (`viaje.almost_over`).
- `pages/encuestas/EncuestasPage.jsx` — «Responder» en Pendientes y el detalle en Por operador.
- `pages/unidades/ConductoresPage.jsx` — el detalle al tocar la calificación (se arma en la página porque `features/units` no puede importar esta funcionalidad).
