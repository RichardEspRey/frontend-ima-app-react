# entities/tire

Las llantas de camiones y cajas: cuándo se cambió cada una y cuántas millas lleva.

## Contenido

- `api/llantas.js` — `useUnidadesConLlantas`, `useRegistrarCambioDeLlantas`, `obtenerUnidadesConLlantas`, `registrarCambioDeLlantas`
- `model/llanta.js` — `ESQUEMAS`, `UMBRAL_MILLAS`, `ESTADO_LLANTA`, `estadoLlanta`, `estadoUnidad`, `cambioMasAntiguo`, `filasDeLlantas`, `TIPOS_CAMBIO`, `grupoDeLlanta`… (13)

Pruebas: `llanta.test.js`.

## Reglas de negocio

- Un camión lleva 10 llantas en tres ejes; una caja, 8 en dos (`ESQUEMAS`).
- Desde 60,000 millas una llanta está próxima a cambio; desde 90,000, por cambiar.
- El estado de la unidad es el de su **peor** llanta, no el de la más antigua.
- Una llanta sin millas está «sin registro»: no se supone que está bien.
- Se cambia una llanta, un yoyo (el par del mismo lado) o un eje completo; el servidor lo vuelve a revisar.

## Quién lo usa

`features/llantas`
