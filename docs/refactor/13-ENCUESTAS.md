# 13 · Encuestas y calificación de operadores

Pedido el 2026-12-07. Un sistema tipo «califica al repartidor», pero para operadores,
y pensado para crecer a otros módulos.

## Qué hace hoy

| Acción en Admin Viajes | Encuesta | Quién la responde (permiso) | ¿Va a Pendientes? |
|---|---|---|---|
| **SALIDA** (Despacho → En ruta) | Antes del viaje · 4 preguntas | quien puede despachar (`viajes_tab_despacho`) | No |
| **Marcar Almost Over** | Después del viaje · 4 preguntas | `encuesta_viaje_despues_responder` (Angélica; Richard para probar) | Sí |

Ajuste del 2026-12-07 (SQL 024): «Antes del viaje» la contesta quien da la salida y nunca
queda pendiente; se le quitó su permiso aparte y usa el de la pestaña Despacho, para que
nadie pueda dar salida sin que se le abra. Cada encuesta lo decide con
`encuestas.genera_pendientes`.

- Escala de 5: Muy malo (1), Malo (2), Regular (3), Bien (4), Muy bien (5).
- Es **por viaje y por operador**: si el viaje lleva dos operadores, se califica a cada uno.
- Si quien aprieta el botón tiene el permiso, se le abre el formulario y el botón cambia a
  «Guardar y dar salida» / «Guardar y marcar Almost Over». Cancelar no cambia el viaje.
- Si no tiene el permiso, el viaje cambia como siempre. Si la encuesta genera pendientes
  («Después del viaje»), queda en la pantalla **Encuestas** (permiso `encuestas_ver`).
- Lo que se haga desde la **app móvil** (que no se modifica) también deja pendiente
  «Después del viaje»: las pendientes se calculan por el estatus del viaje. Una salida
  dada desde el celular se queda sin «Antes del viaje».
- Si `encuestas.php` no responde (por ejemplo, antes de subirlo), los botones siguen
  funcionando como antes.
- La calificación de cada operador sale en **IMA Manager › Conductores** (chip con
  promedio y número de encuestas; al pasar el mouse, el promedio por categoría).

### Pantalla Encuestas

- **Pendientes**: viaje, operador, encuesta, estatus. «Responder» solo a quien tiene el
  permiso de esa encuesta.
- **Respondidas**: con filtro por encuesta y operador; se despliega pregunta por pregunta.
- **Por operador**: promedio general y por categoría, de mejor a peor.

Cuentan como pendientes los viajes **creados desde el día que se suba el SQL**
(`encuestas.aplica_desde`), para no abrir con cientos de viajes viejos.

| Encuesta | Estatus del viaje que la vuelven pendiente |
|---|---|
| Antes del viaje | — (no genera pendientes) |
| Después del viaje | Almost Over, Completed |

## Base de datos (SQL 023 y 024)

```
encuesta_escalas ── encuesta_escala_opciones
       │
encuestas ── encuesta_preguntas ── encuesta_categorias
    │                │
encuesta_respuestas ── encuesta_respuesta_valores
```

- **encuestas**: una por formulario. Dice a quién se califica (`sujeto_tipo`), sobre qué
  (`contexto_tipo`), qué acción la pide (`evento`), qué permiso la responde (`permiso`) y
  si deja pendiente lo que no se contestó (`genera_pendientes`).
- **encuesta_categorias** son compartidas (Puntualidad, Actitud y respeto,
  Responsabilidad, Desempeño): así se promedia «Puntualidad» de antes y después juntas.
- **encuesta_respuestas**: una encuesta llenada para un sujeto en un contexto. Única por
  (encuesta, contexto, sujeto). La hora va en UTC (MySQL va en hora de Arizona).
- **encuesta_respuesta_valores**: la opción elegida en cada pregunta.
- Las preguntas no se editan: se desactivan y se agrega otra, para que las respuestas
  viejas sigan apuntando al texto que se contestó.
- Sin llaves foráneas a `trips`, `drivers` ni `Users_credentials`: esas tablas se borran
  desde la app y la llave lo impediría. El PHP valida la pertenencia.
- Las tablas nuevas no tienen triggers de bitácora. Si se quieren, se regeneran con
  `generar-triggers-bitacora.py`.

## Backend (`encuestas.php`, nuevo)

`paraEvento`, `guardar`, `pendientes`, `respondidas`, `detalle`, `calificaciones`,
`catalogo`. No modifica ningún endpoint existente.

Piezas que se enchufan (principio abierto/cerrado):

- `ContextoEncuesta` — de dónde salen los calificados y los pendientes. Hoy:
  `ContextoViaje` (operador principal y segundo del viaje; estatus por evento).
- `SujetoEncuesta` — cómo se llama cada calificado. Hoy: `SujetoConductor`.

## Cómo crece

| Quiero… | Qué se hace |
|---|---|
| Que otra persona responda | Prender su switch en el Gestor de accesos (grupo «Encuestas»). |
| Cambiar una pregunta | SQL: desactivar la vieja e insertar la nueva. |
| Otra encuesta de viajes/operadores | SQL: fila en `encuestas`, sus preguntas y su permiso en `features` + entrada en `menuConfig.js`. |
| Que otra acción pida encuesta | Evento nuevo en `ContextoViaje::ESTATUS_POR_EVENTO` y `pedirEncuesta({ evento })` en el botón. |
| Encuestas en otro módulo (órdenes, inspecciones…) | Clase `ContextoX` en el PHP + una línea en `contextos()`. |
| Calificar otra cosa (camiones, proveedores…) | Clase `SujetoX` + una línea en `sujetos()`. |

En el front todo es genérico: `useEncuestaEvento().pedirEncuesta({ evento, contextoId })`
devuelve `guardada`, `cancelada`, `pendiente` o `sin_encuesta`, y `EncuestaDialog` pinta
cualquier encuesta con cualquier escala.

## Lo que no protege

La API no autentica: el permiso se revisa con el `_usuario` que manda la app. Evita que
alguien responda por error; no detiene a alguien que use `curl`.
