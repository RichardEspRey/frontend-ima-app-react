# features/reporte-total

El estado de resultados de un rango de fechas (main 1.6.6, `ReporteTotalModal` de Richard).

## Contenido

- `ui/ReporteTotalModal.jsx` — `ReporteTotalModal`

## Cómo funciona

- Paso 1: se eligen las fechas (`rangoReporteValido`). Paso 2: `useReporteTotal` de `entities/report` trae el reporte de `reporte_total.php`.
- Ventas totales, gastos de operación (lista plana) y gastos de administración desplegables por tipo → categoría → subcategoría.
- Los totales y la utilidad de operación salen de `totalesReporte`; las fechas se escriben con `fechaLarga` sin pasar por `Date`.

## Quién lo usa

`pages/reports`
