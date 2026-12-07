# entities/survey

Encuestas: un formulario que califica a alguien (hoy, operadores) sobre algo (hoy, un viaje).
Diseño completo en `docs/refactor/13-ENCUESTAS.md`.

## Contenido

- `api/encuestas.js` — `encuestasParaEvento`, `guardarEncuesta`, `obtenerPendientes`, `obtenerRespondidas`, `obtenerDetalle`, `obtenerCalificaciones`, `obtenerPerfil`, `obtenerCatalogo` y sus hooks (`useCatalogoEncuestas`, `usePendientesEncuestas`, `useRespondidasEncuestas`, `useDetalleEncuesta`, `useCalificaciones`, `usePerfilCalificacion`, `useGuardarEncuesta`).
- `model/encuestas.js` — `EVENTO_ENCUESTA`, `RESULTADO_ENCUESTA`, el estado del formulario (`elegirValor`, `faltantes`, `armarEnvios`…), `fechaUtcLocal`, `indicePorSujeto`, `encuestaParaPendiente`, `etiquetaNivel`, `ejesParaRadar`.

Pruebas: `encuestas.test.js`. Mostrar la calificación y dibujar el radar viven en `shared` (`calificacion.js`, `radar.js`, `ChipCalificacion`, `GraficaRadar`).

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `encuestas.php` | `paraEvento` | `encuestasParaEvento()` |
| `encuestas.php` | `guardar` | `guardarEncuesta()` |
| `encuestas.php` | `pendientes` | `obtenerPendientes()` |
| `encuestas.php` | `respondidas` | `obtenerRespondidas()` |
| `encuestas.php` | `detalle` | `obtenerDetalle()` |
| `encuestas.php` | `calificaciones` | `obtenerCalificaciones()` |
| `encuestas.php` | `perfil` | `obtenerPerfil()` |
| `encuestas.php` | `catalogo` | `obtenerCatalogo()` |

## Reglas de negocio

- Una encuesta por (encuesta, viaje, operador); con dos operadores se califica a cada uno.
- Responder exige el permiso de la encuesta (`encuestas.permiso`); ver la pantalla, `encuestas_ver`. Ser Admin no basta.
- «Antes del viaje» usa el permiso de la pestaña Despacho y **no genera pendientes** (`genera_pendientes = 0`, SQL 024): se contesta al dar salida. «Después del viaje» sí: si no la contesta quien marca Almost Over, queda en Pendientes (`generaPendientes`).
- Las pendientes salen del estatus del viaje, así cuentan también las acciones hechas desde la app móvil.
- La calificación la calcula el servidor (SQL 025): cada pregunta vale puntos y cada respuesta da una parte; una evaluación (Antes + Después de un viaje) vale obtenidos / posibles × 100, y la calificación es el promedio de las últimas 10. El radar es el promedio 1–5 por categoría en esas mismas evaluaciones. Ver `docs/refactor/13-ENCUESTAS.md`.
- Las fechas llegan en UTC y se muestran en hora de Monterrey (`fechaUtcLocal`).
- Si el servidor rechaza un guardado con 409, la encuesta ya estaba contestada y se da por buena.

## Quién lo usa

- `features/surveys` — el formulario y `useEncuestaEvento`.
- `features/units` — la columna Calificación de Conductores.
- `pages/encuestas/EncuestasPage.jsx`.
