# entities/kpi

Indicadores por mes (últimos 12) contra una meta fija que se captura a mano. Cada persona
ve en Inicio solo los KPIs que le asignan en el Gestor de KPIs. Esquema en
`docs/sql/026-kpis.sql`; endpoint en `docs/backend/kpis.php`.

## Contenido

- `api/kpis.js` — `obtenerMisKpis`, `obtenerCatalogoKpis`, `obtenerSuscriptoresKpis`, `asignarKpi`, `guardarMetaKpi` y sus hooks (`useMisKpis`, `useCatalogoKpis`, `useSuscriptoresKpis`, `useAsignarKpi`, `useGuardarMetaKpi`).
- `model/kpis.js` — `MESES_EN_INICIO`, `conUltimosMeses`, `SENTIDO_KPI`, `ESTADO_MES_KPI`, `BASES_FECHA_KPI`, `BASES_FECHA_ETAPA_KPI`, `cuentaEtapas`, `basesFechaDe`, el estado de cada mes (`estadoMes`, `mesesConEstado`, `resumenKpi`), textos (`mesCorto`, `mesLargo`, `textoMeta`, `formatoValorKpi`, `textoSinFecha`), `validarMeta`, la vista previa de la meta (`metaComoTexto`, `conMetaDeBorrador`) y la búsqueda de personas.

Pruebas: `kpis.test.js`. Las tarjetas, el diálogo de la meta y el panel de Inicio están en `features/kpis`.

## Endpoints que consume

| Endpoint | op | Función |
|---|---|---|
| `kpis.php` | `mios` | `obtenerMisKpis()` |
| `kpis.php` | `catalogo` | `obtenerCatalogoKpis()` |
| `kpis.php` | `suscriptores` | `obtenerSuscriptoresKpis()` |
| `kpis.php` | `suscribir` / `desuscribir` | `asignarKpi()` |
| `kpis.php` | `guardar_meta` | `guardarMetaKpi()` |

## Reglas de negocio

- **Viajes completados:** viajes en estatus Completed por mes. La meta es un mínimo.
- **Millas vacías:** suma de las millas prácticas de las etapas Empty Mileage de los viajes completados. La meta es un tope: menos es mejor.
- **Ingresos por tarifa:** suma de `rate_tarifa` de las etapas que no son Empty Mileage de los viajes completados, en USD. La meta es un mínimo (SQL 028).
- `sin_fecha`: viajes completados creados en los 12 meses que no tienen la fecha base; no entran en ninguna barra.
- **KPIs por etapa** (`cuenta = "etapas"`, hoy solo «Ingresos por tarifa», desde el 2026-12-16): cada etapa con carga cae en el mes de su propia fecha —'regreso' es la entrega y 'salida' la carga— y cuentan las ya entregadas aunque el viaje siga abierto, como la facturación de Reportes. `sin_fecha` cuenta etapas sin ninguna de las dos fechas. Ver `docs/backend/kpis.php` (`POR_ETAPA`) y `docs/sql/030`.
- Un viaje cae en el mes de su fecha de regreso, o de su salida si así se configura en el KPI.
- El mes en curso no se pinta de rojo mientras aún puede llegar a una meta mínima; con un tope, sí, en cuanto lo pasa.
- Permisos: `kpis_gestor` entra al Gestor de KPIs; `kpis_metas` cambia metas. Se reparten en el Gestor de accesos.
