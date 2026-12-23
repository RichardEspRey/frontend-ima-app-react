# features/expense-manager

Expense Manager: la tabla de gastos generales con sus filtros, su orden y el alta de gastos.

## Contenido

- `estilos.js` — `DATEPICKER_CSS`, `money`, `moneyMXN`
- `ui/ExpenseTypeChart.jsx` — `ExpenseTypeChart`
- `ui/FiltrosGastos.jsx` — `FiltrosGastos`
- `ui/GastoRow.jsx` — `GastoRow`
- `ui/ModalNuevoGasto.jsx` — `ExpenseModal`
- `ui/SolicitarEliminacionDialog.jsx` — `SolicitarEliminacionDialog`
- `ui/SolicitudesEliminacion.jsx` — `SolicitudesEliminacion`
- `ui/TablaGastos.jsx` — `TablaGastos`

## Cómo funciona

- El filtrado, el orden y los totales son reglas de `entities/expense`; aquí solo se pintan.
- Los filtros sobreviven a la navegación en `entities/expense` (`useGastosFiltrosStore`).

## Pendiente

- `ModalNuevoGasto.jsx` pasa de 550 líneas.
- `estilos.js` exporta formatos de dinero que deberían vivir en `shared/lib/formato.js`.

## Quién lo usa

`pages/gastos`

## Orden de servicio desde el gasto (2026-12-23)

Solo para gastos con conceptos de Mantenimiento. Al capturar se elige «Gasto normal» o «Con
orden de servicio» (`OrdenDesdeGasto`); uno ya capturado la levanta con la llave de su fila
(`CrearOrdenDeGastoDialog`). El gasto se guarda primero y la orden después. Sin el SQL 039 y
el `mtto.php` nuevo se puede capturar con orden, pero no hay etiquetas, ni llave, ni «Sigue
pendiente» (`useOrdenesDeGastos` entrega `disponible: false`).

## Solicitudes de eliminación (2026-12-18)

Quien no tiene `gastos_eliminar` (ni es Admin) ve en cada fila el botón ámbar para pedir que
se elimine el gasto (`SolicitarEliminacionDialog`, con motivo). Quien sí lo tiene ve la pestaña
«Solicitudes de eliminación» (`SolicitudesEliminacion`): aprobar borra el gasto con el mismo
`borrarGasto` (deleteExpense) y después marca la solicitud; rechazar deja una nota. Todo pasa
por `entities/expense` → `api/solicitudes.js` (`solicitudes_gastos.php`, SQL 036).
