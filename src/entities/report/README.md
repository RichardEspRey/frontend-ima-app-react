# entities/report

Las gráficas del tablero de Reports, todas de `charts.php`.

## Contenido

- `api/graficas.js` — `GRAFICAS`, `obtenerGrafica`, `useGrafica`, `useGraficas`
- `model/graficas.js` — rangos y periodos, `finanzasPorMes` (cobrado + por cobrar), `mantenimientoPorMes`, `dieselPorMes`, `preciosEnRango`, `mesCerrado`, `variacion` y formatos (`dinero`, `dineroCorto`, `numero`)

Pruebas: `graficas.test.js`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `charts.php` | `chart_` | `obtenerGrafica()` |

## Reglas de negocio

- Las gráficas son una tabla de datos (`GRAFICAS`) con el `op` de cada una: agregar una es agregar una línea, no otra copia del mismo pedido.
- Se piden en paralelo (`useGraficas`): una lenta no retrasa a las demás.
- El diesel mensual sale de `chart_diesel_table`, que ya viene por mes; `chart_diesel` (una fila por carga) ya no se pide.
- `ultimosMeses` va por calendario, no por posición: si falta un mes, el rango no se recorre.
- El periodo `0000-00` de mantenimiento (gastos sin fecha) se descarta.
- Facturación: la barra completa es lo facturado, apilada en cobrado + por cobrar.

## Quién lo usa

`pages/reports`
