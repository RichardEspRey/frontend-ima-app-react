# entities/audit

La bitácora de auditoría: quién hizo cada cambio, cuándo y con qué datos. Diseño en
`docs/refactor/10-BITACORA.md`; el servidor es `docs/backend/bitacora_lib.php` (escribe)
y `docs/backend/bitacora.php` (consulta).

## Contenido

- `api/bitacora.js` — `LLAVE_BITACORA`, `obtenerBitacora`, `obtenerDetalleBitacora`, `obtenerFiltrosBitacora`, `useBitacora`, `useDetalleBitacora`, `useFiltrosBitacora` (7)
- `model/bitacora.js` — `ZONA_BITACORA`, `MODULOS`, `moduloDe`, `accionDe`, `horaLocal`, `rangoEnUtc`, `leerDatos`, `nombreDeUsuario`… (13)
- `model/resultado.js` — `RESULTADO`, `SIGNIFICADO`, `resultadoDe`, `explicarResultado`, `textoDeDato`: qué significa cada error y qué hacer

Pruebas: `bitacora.test.js`, `resultado.test.js`.

## Historial de un registro (2026-12-19)

`model/historial.js` traduce los cambios de `bitacora.php` → `historial` a renglones
legibles (`describirCambio`, `agruparHistorial`, etiquetas de tablas y columnas) y
`api/bitacora.js` → `obtenerHistorial` / `useHistorial` los pide. La ventana vive en
`features/historial`; la abren Expense Manager, Administrador de viajes y Conductores.
