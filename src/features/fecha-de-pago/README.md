# features/fecha-de-pago

El diálogo que pide la fecha real del pago en Ventas.

## Contenido

- `ui/DialogoFechaDePago.jsx` — `DialogoFechaDePago`

## Cómo funciona

- Sale solo cuando una etapa que llegó naranja (cobrada, pendiente de pago) se cambia a verde (`pideFechaDePago` en `entities/finance`).
- Marco de diálogos de `shared/ui`: tarjeta con invoice, tarifa, compañía, ruta y fecha de cobro, y los días de crédito en vivo con el chip de éxito, aviso o peligro (30 y 45 días, como la tabla).
- Arranca en hoy; no acepta fechas futuras ni anteriores a `fecha_inicio_cobro` (`fechaDePagoValida`).
- La fecha viaja en `I_pago_stage_bulk` como `fecha_pago`; el servidor la guarda en `fecha_pago_final` con la hora de `fecha_inicio_cobro`, así los días de crédito salen exactos. Sin ese campo el servidor sigue poniendo la hora del guardado.

## Quién lo usa

`pages/finanzas` (FinanzasPage)
