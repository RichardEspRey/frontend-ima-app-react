# features/kpis

Lo que se ve de los KPIs: la tarjeta de cada uno, el panel del Gestor y la lista que va en la
columna derecha de Inicio. Los datos y las reglas están en `entities/kpi`.

- `TarjetaKpi` — el mes en curso en grande, el último mes cerrado y una barra por mes (5 en Inicio con `meses={MESES_EN_INICIO}`, 12 en el Gestor): verdes si se
  cumplió la meta, rojas si no, azul rayado el mes en curso y gris sin meta. La meta es la
  línea punteada. Si hay viajes sin la fecha base, lo dice abajo («8 viajes sin fecha de
  regreso») con la explicación en el tooltip.
- `PanelKpi` — el detalle en el Gestor: meta con vista previa en vivo (la tarjeta se pinta con
  lo que se escribe, antes de guardar), fecha base (solo si el KPI se calcula sobre viajes) y
  quién lo ve, con búsqueda y agregar/quitar a todos. Guarda la meta con `useGuardarMetaKpi`.
- `MiniSerieKpi` — los 12 meses en miniatura para la lista del Gestor.
- `COLORES_ESTADO_KPI` — el color de cada estado de mes; lo comparten las tres piezas y Mi perfil.
- `IndicadoresInicio` — los KPIs asignados a quien tiene la sesión (`useMisKpis`). Solo se ven:
  la meta se cambia en el Gestor.

Quien usa `PanelKpi` decide si se puede editar la meta (`kpis_metas`) con `puedeEditar`. Un KPI
nuevo no toca nada aquí: llega con su unidad, decimales, sentido y módulo.
