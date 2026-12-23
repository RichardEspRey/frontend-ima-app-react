# entities/tire

Las llantas de camiones y cajas: cuándo se cambió cada una y cuántas millas lleva.

> **Datos de ejemplo.** No hay endpoint todavía: lo que se ve es inventado y registrar un
> cambio no guarda nada. `SON_DATOS_DE_EJEMPLO` hace que la pantalla lo diga.

## Contenido

- `api/llantas.js` — `useUnidadesConLlantas`, `useRegistrarCambioDeLlantas`, `obtenerUnidadesConLlantas`, `registrarCambioDeLlantas`, `SON_DATOS_DE_EJEMPLO`
- `api/ejemplo.js` — `unidadesDeEjemplo`
- `model/llanta.js` — `ESQUEMAS`, `UMBRAL_MILLAS`, `ESTADO_LLANTA`, `estadoLlanta`, `estadoUnidad`, `cambioMasAntiguo`, `filasDeLlantas`, `conCambio`… (12)

Pruebas: `llanta.test.js`.

## Reglas de negocio

- Un camión lleva 10 llantas en tres ejes; una caja, 8 en dos (`ESQUEMAS`).
- Desde 60,000 millas una llanta está próxima a cambio; desde 90,000, por cambiar.
- El estado de la unidad es el de su **peor** llanta, no el de la más antigua.
- Una llanta sin millas está «sin registro»: no se supone que está bien.

## Cuando exista el endpoint

1. Hacer que `obtenerUnidadesConLlantas` y `registrarCambioDeLlantas` llamen a la API, con
   su `ENDPOINTS` y su `@endpoint`.
2. Que el registro mande quién lo hizo, e invalidar `LLAVE_LLANTAS` al terminar.
3. Poner `SON_DATOS_DE_EJEMPLO` en `false` y borrar `api/ejemplo.js`.

## Quién lo usa

`features/llantas`
