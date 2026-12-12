# features/kpis

Lo que se ve de los KPIs: la tarjeta de cada uno, el diálogo para cambiar su meta y la lista
que va en la columna derecha de Inicio. Los datos y las reglas están en `entities/kpi`.

- `TarjetaKpi` — el mes en curso en grande, el último mes cerrado y 12 barras: verdes si se
  cumplió la meta, rojas si no, azul rayado el mes en curso y gris sin meta. La meta es la
  línea punteada.
- `DialogoMetaKpi` — meta y fecha base (solo si el KPI se calcula sobre viajes). Guarda con
  `useGuardarMetaKpi`, que refresca Inicio y el Gestor.
- `IndicadoresInicio` — los KPIs asignados a quien tiene la sesión (`useMisKpis`).

Quien usa estas piezas decide si se puede editar la meta (`kpis_metas`) y lo pasa como
`onEditar` / `puedeEditar`. Un KPI nuevo no toca nada aquí: llega con su unidad, decimales,
sentido y módulo.
