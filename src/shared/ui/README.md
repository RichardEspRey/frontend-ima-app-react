# shared/ui

Piezas de interfaz reutilizables. **Cero lógica de negocio**: nada de aquí sabe qué es un
gasto, un viaje o un empleado. Si un componente necesita saberlo, va en `features/`.

## Contenido

| Pieza | Qué resuelve |
|---|---|
| `DataTable` | Tabla con columnas declarativas, orden por columna y los tres estados (cargando, error, vacío). Sustituye el patrón copiado en **45 archivos**. |
| `PageHeader` | Sección, título, descripción y acciones. Estaba copiado con variaciones en casi todas las pantallas. |
| `Estado` | Un estado: el dibujo (un círculo que se llena, palomita, alerta, error) y texto normal, sin pastilla. `Suelto` es para el dato que no es un estado (moneda, categoría, conteo). |
| `StatCard` | Tarjeta de cifra: etiqueta, número grande y nota al pie. |
| `ErrorBoundary` | Aísla el fallo de una pantalla para que no deje la app en blanco. Se monta **por página** en el layout; `general` envuelve la app entera en `main.jsx` y `oculto` envuelve lo accesorio (la campana). |
| `avisarFallo` | Aviso discreto para lo que no cargó. Un `catch` nunca se queda solo en la consola. |
| `AvisoSinConexion` | Franja mientras la API no responde o la pantalla enseña información guardada. |
| `notify` | Avisos y confirmaciones. Envuelve una sola librería. |
| `estilos` | Los tokens del sistema de diseño: cabeceras, tarjetas, botones, chips. |
| `movimiento` | La entrada de cada pantalla (`ENTRADA_PANTALLA_SX`) y la curva de las animaciones. Se aplica una vez en `DashboardLayout`. |

## DataTable

Agregar una columna es agregar un objeto, no editar el componente:

```jsx
const columnas = [
  { id: 'nombre', label: 'Nombre', ordenable: true },
  { id: 'sueldo', label: 'Sueldo', ordenable: true, align: 'right',
    valor:  (e) => e.sueldo,
    render: (e) => `$${e.sueldo.toFixed(2)}` },
]

<DataTable filas={empleados} columnas={columnas} cargando={isLoading} />
```

`render` es lo que se pinta; `valor` es por lo que se ordena. Se separan porque una
columna de dinero se pinta como `"$1,500.00"` y se ordena como `1500`.

El orden reutiliza la semántica que ya tenía el Expense Manager, ahora en
`shared/lib/orden`: ciclo **ascendente → descendente → sin orden**, y los valores vacíos
**siempre al final**, en las dos direcciones. El tercer estado del ciclo importa: permite
volver al orden natural que trae la API sin recargar.

Por omisión el orden es interno. Pasa `orden` y `onOrdenChange` solo si la pantalla
necesita conservarlo entre navegaciones.

## notify

```js
notify.exito('Guardado correctamente')
notify.error(e, 'No se pudo guardar')      // acepta un Error directamente
notify.aviso('El nombre es obligatorio')

const acepto = await notify.confirmar({     // devuelve booleano, no {isConfirmed}
  titulo: '¿Eliminar empleado?',
  mensaje: 'El historial de pagos previos se mantendrá intacto.',
  confirmar: 'Eliminar',
})
```

**Por qué existe**: el proyecto usaba tres librerías para lo mismo — `sweetalert2`,
`react-toastify` y `@pablotheblink/flashyjs` — y las tres se ven distintas entre sí y
distintas del resto de la app. Hoy no hay ninguna: los avisos se pintan con las piezas propias y el
tema del proyecto.

`notify` no pinta, **encola**: por eso se puede llamar desde un `catch`, desde el
manejador global de errores o desde un hook, sin que ninguno de esos sitios sea un
componente. Quien pinta es `AnfitrionAvisos`, montado una sola vez en `ThemeProvider`.

- `notify.discreto(...)` es el aviso flotante que no bloquea; para fallos de fondo.
- `notify.cargando()` bloquea, y **cualquier aviso posterior lo releva**: no hace falta
  cerrarlo a mano al terminar de guardar.
- `notify.subida(estado)` dice cuánto va de una subida; se pasa como `alSubir` a quien guarda.
- `formato` acepta marcas de HTML y es el único punto de la app donde entra HTML sin
  escapar. Está aislado en `avisos/AnfitrionAvisos.jsx` para que sea auditable.

## estilos

Los tokens del sistema: `HEADER_ROW_SX`, `HEADER_CELL_SX`, `TABLE_CONTAINER_SX`,
`DARK_BTN_SX`, `GHOST_BTN_SX`, `CHIP_SX`, `CARD_SX`, `ICON_BTN_SX`, `CELL_STRONG_SX`…

Vivían en `src/styles/estilosTabla.js` y los usaban 11 archivos; se movieron aquí porque
son interfaz compartida. Ese archivo quedó como puente `@deprecated` mientras los
consumidores viejos pasan por su incremento.

**`DataTable` y `PageHeader` ya los aplican de fábrica.** Una pantalla que use esos dos
componentes se ve como el Expense Manager y el Administrador de viajes sin escribir una
sola regla de estilo. Cambiar el diseño de todas las tablas del proyecto es editar
`estilos.js`.

Para lo que no cubran esos componentes —botones, tarjetas, chips— se importan los tokens
directo: `import { DARK_BTN_SX } from "../../shared/ui/estilos"`. Nada de colores a mano.

## StatCard

```jsx
<StatCard
  etiqueta="Nómina total (MXN)"
  valor="$18,800.00"
  pie="Pagado a 7 empleado(s)"
  acento={COLOR.EXITO}
  icono={<MonetizationOnIcon fontSize="small" />}
/>
```

**Tarjeta blanca con borde fino, y el color solo en la cifra.** No lleva fondo de color ni
barra lateral gruesa: eso compite con el dato en vez de destacarlo, y es lo que hacía que
el Desglose de Nómina no se pareciera al resto de la app.

El icono va junto a la etiqueta y no junto al número, para que una fila de tarjetas se lea
de un vistazo por sus cifras.

## Cuidado con `<Typography>` y los `div`

`Typography` renderiza `<p>` por omisión. Un `<Chip>`, un `<Box>` o cualquier `div`
dentro de él es HTML inválido: React lo avisa en consola y **ningún test en jsdom lo
detecta**. Si vas a meter un componente dentro, pásale `component="div"`.

Pasó dos veces en el incremento 5, una de ellas en este mismo `DataTable`.

## Regla

`shared/ui` no importa nada de `entities/`, `features/` ni `pages/`. El linter lo verifica.

## Diseño: de dónde sale el aspecto

La app no usa MUI. Todo lo visual vive aquí:

| Qué | Dónde |
|---|---|
| Colores, sombras y tipografía, en claro y oscuro | `hojas/tema.css` (variables) y `tokens.js` (`COLOR`, `TINTE`…) |
| Piezas con la misma forma de uso que tenía MUI (`sx` incluido) | `piezas/` |
| Controles nuevos: `Boton`, `Insignia`, `Tabla`, `CampoTexto`, `PestanasLinea`, menús | `controles/` |
| Íconos (Phosphor), con los nombres que ya se usaban | `iconos.jsx` |
| Modo claro, oscuro o el del sistema | `temaActivo.js`, `SelectorTema.jsx`, `public/tema-inicial.js` |

Reglas que conviene no romper:

- **Un color nunca se escribe a mano**: se usa `COLOR`, `TINTE` o una clase (`text-fg-muted`),
  porque un `#fff` fijo no cambia en modo oscuro. La excepción son mapas y PDF: `COLOR_FIJO`.
- **Fondo de color con texto blanco**: la versión `_SOLIDO` o `.solido`; las demás se aclaran
  en modo oscuro y el texto dejaría de leerse.
- El azul es solo para la acción principal y lo activo. Los estatus conservan su color.
- Sin barras laterales de color, degradados, mayúsculas espaciadas ni rótulos sobre el título.

## Cómo se escriben los textos

Lo que lee la oficina sigue estas reglas en toda la app:

- **El título dice qué pasó**: «Viaje guardado», «No se pudo guardar el viaje». Nunca
  «¡Éxito!», «Error» o «Atención» solos. `notify` pone un mensaje corto como título.
- **Las confirmaciones preguntan la acción y el botón la repite**: «¿Eliminar el gasto?» →
  «Eliminar» / «Cancelar». Sin «¿Estás seguro…?», «Sí, …» ni «OK». Debajo, solo la
  consecuencia, si la hay.
- **Sin descripciones que repitan el título.** Un subtítulo se justifica si trae un dato:
  un criterio, una fórmula, una hora.
- **Mayúscula solo al inicio** y en nombres propios. Los estatus y el vocabulario de la
  oficina (Almost Over, Trip Number, Fleet One) se quedan como se usan.
- **De tú, sin «por favor»**, sin emojis ni signos de exclamación.
- **Nada técnico a la vista**: ni nombres de campos, ni tablas, ni milisegundos.
- `…` y no `...`; «Ej.» y no «Ej:».

## Qué hacer cuando algo falla

- **Falló algo que la persona pidió** (guardar, borrar): `notify.error(mensajeDeError(error, "No se pudo guardar el viaje."))`,
  y el diálogo se queda abierto con lo capturado.
- **No cargó un dato de la pantalla**: `avisarFallo("No se pudieron cargar los viajes", error)`.
- **No cargó nada y sin eso la pantalla no sirve**: `<EstadoError onReintentar={…} />`.
- **Nunca `error.message` directo**: puede ser un error de programación. `mensajeDeError` lo distingue.
