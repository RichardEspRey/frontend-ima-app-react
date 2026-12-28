# Normalizar la base sin que deje de funcionar nada

**Sí se puede**, por partes y no de golpe. Entendí «toda la base»; si pensabas en una tabla en particular, dímelo y empezamos por ella.

## Lo que medí en la copia del 27 de diciembre
- 117 tablas, 79 sin relación con otra. No hay viajes ni compañías repetidos: la base está mejor de lo que parece.
- 798 tickets de diesel y 49 de gastos de viaje apuntan a un registro que ya no existe.
- 309 de 741 servicios de taller tienen la reparación escrita a mano, fuera del catálogo. En gastos de viaje, el tipo es texto libre.
- Datos partidos: 3 columnas de anticipo por pago y 6 tablas casi iguales para la revisión del camión.
- `users` duplica las cuentas, hay 2 respaldos olvidados y `gastos.proveedor` está vacío en los 2,131 gastos.

## Cómo se conserva lo que ya funciona
1. **Agregar** lo nuevo junto a lo viejo, sin renombrar ni borrar.
2. **Copiar** los datos y mantener ambos iguales con triggers, aunque guarde una versión anterior o la móvil.
3. **Cambiar** los PHP para leer de lo nuevo, con la misma respuesta de siempre.
4. **Retirar** lo viejo al final, cuando la bitácora muestre que nadie lo usa y se confirme con la app móvil.

## Pasos, uno a la vez
- [x] **0. Red de seguridad (hecho el 2026-12-28).** Un comparador en el ambiente de pruebas: guarda lo que responde cada consulta y avisa si algo cambia. Ensayo también cómo deshacer cada paso.
- [ ] **1. Relaciones sin conflictos (entregado, falta subir; IFTA queda fuera hasta verlo con Richard).** Unir a su registro principal diesel, gastos de viaje, servicios, refacciones, facturas y estatus de caja: hoy tienen 0 registros sueltos. Antes reviso cada pantalla que borra, porque una relación puede impedir un borrado que hoy funciona.
- [ ] **2. Registros sueltos.** Los 798 y 49 tickets salen de que, al borrar una carga o un gasto, no se borran sus tickets. Corregir la causa y darte la lista. No se borra nada sin tu visto bueno.
- [ ] **3. Catálogos.** Reparaciones y tipos de gasto de viaje: se agrega el catálogo y se conserva el texto original. Unir 5 cajas externas y 1 almacén repetidos.
- [ ] **4. Datos partidos.** Anticipos en su propia tabla y las 6 de revisión en una sola. Las toca la móvil: las viejas siguen vivas hasta que Richard instale la versión nueva.
- [ ] **5. Tipos de dato.** Montos exactos en diesel y gastos de viaje, fechas `0000-00-00` como vacías y acentos en un solo formato.
- [ ] **6. Retirar lo viejo.** `users`, `permissions`, respaldos y columnas sin uso, con copia previa.

## Cómo se entrega cada paso
- Lo pruebo en el ambiente local y te doy SQL en envíos cortos, los PHP, la comprobación y cómo deshacerlo. Tú lo subes, en horario tranquilo y con respaldo del día.
- Los triggers se instalan con un PHP de un solo uso: phpMyAdmin los rompe. Si se retira una columna, también se regeneran los de la bitácora.

## Fuera de este plan
- Unir las tablas de documentos de viajes, conductores, camiones y cajas: mucho riesgo y poca ganancia por ahora.
- IFTA solo recibe su relación con el viaje, y lo hablamos antes con Richard.

## Necesito que decidas
1. **Aprobado:** empezamos con los pasos 0 y 1, que no cambian ningún dato.
2. **Resuelto:** la app móvil la llevan Emiliano (más) y Richard, y Richard la instala. Antes del paso 6 hay que revisar su código y confirmar que todos los operadores tengan la versión nueva.
