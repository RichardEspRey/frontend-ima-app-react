# `save_expense.php` · dos cambios en el `case 'Alta'`

## 1. Que un gasto pueda no tocar el inventario

Hoy, todo detalle con categoría 1, 2 o 3 —Refacciones, Herramienta, Consumibles— crea o
engorda un artículo del inventario y registra su movimiento. Para los gastos capturados a
mano eso está bien y se queda igual. Para los que nacen de una orden de servicio no: la
orden ya no consume del inventario, así que el stock crecería sin que nada lo baje.

Dentro del `case 'Alta'`, después de leer `$detailsData`, agregar:

```php
        // Los gastos que nacen de una orden de servicio no alimentan el inventario: la
        // orden ya no consume de ahí, así que el stock crecería sin que nada lo baje.
        $omitirInventario = !empty($_POST['omitir_inventario']);
```

Y cambiar la condición del bloque de inventario:

```php
                if (!$omitirInventario && in_array($detalle['id_categoria_mantenimiento'], $categoriasInventario)) {
```

Eso es todo: sin el campo, el archivo se comporta **exactamente** como hoy.

## 2. Que los errores se vean

El `catch (Exception $e)` no atrapa los errores fatales de PHP —`TypeError` y compañía—
porque esos son `Error`, no `Exception`. Por eso, cuando mandé un detalle con categoría y
sin subcategoría, la respuesta fue **HTTP 500 con el cuerpo vacío**: el mensaje nunca se
escribió. Costó tres pruebas averiguar qué pasaba; con esto se habría visto a la primera:

```php
        } catch (Throwable $e) {
```

`Throwable` cubre `Exception` y `Error`, así que no se pierde nada de lo que ya atrapaba.

## De paso: por qué truena sin subcategoría

Cuando el detalle trae categoría 1, 2 o 3 y la subcategoría va en `null`, algo de la
cadena `normalizarSubcategoria` → `verificarArticuloExistente` → `crearArticuloInventario`
lanza un error fatal. Comprobado contra producción:

| Detalle enviado | Respuesta |
|---|---|
| sin `id_categoria_mantenimiento` | 200 |
| categoría 1, subcategoría `null` | 500, cuerpo vacío |
| categoría 1, subcategoría 1 (Llantas) | 200 |

El constructor de órdenes ya pide la subcategoría como obligatoria, así que no volverá a
mandarla nula. El cambio a `Throwable` es para la próxima vez que algo así pase.

## 2026-12-23 — un renglón puede omitir el inventario

Para los gastos que nacen con orden de servicio (SQL 039). La única línea que cambia es la
condición que alimenta el inventario en `Alta`:

```php
if (!$omitirInventario && empty($detalle['omitir_inventario']) && in_array($detalle['id_categoria_mantenimiento'], $categoriasInventario)) {
```

Retrocompatible: quien no manda `omitir_inventario` en el renglón queda igual que antes.

## Gastos que no se duplican (2026-12-26)

Requiere `docs/sql/041-envios-unicos.sql` y `envio_unico.php`. El alta acepta `clave_envio`; sin ella
(app anterior y móvil) se comporta igual que antes. `op=getEnvioUnico` solo lee y dice si quedó activo.

```diff
--- save_expense.php (2026-12-23)
+++ save_expense.php
@@ -13,4 +13,10 @@
 include_once 'conexion.php';
 
+// Evita gastos duplicados. Si el archivo falta o falla, los gastos se guardan como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 // --- Ruta para guardar archivos ---
 define('UPLOAD_DIR', 'Uploads/Expense/');
@@ -337,4 +343,22 @@
         try {
             $db->beginTransaction();
+
+            // Solo la app nueva manda clave. Sin ella, nada de esto se ejecuta.
+            $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'gasto', EnvioUnico::huella([
+                    $_POST['generalData'], $_POST['detailsData'], $omitirInventario,
+                ]));
+
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(['status' => 'success', 'message' => 'El gasto ya se había guardado.', 'id_gasto' => (string)$envio['id'], 'ya_existia' => true]);
+                    break;
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException("Este gasto ya se guardó como #{$envio['id']}, pero con otros datos. No se guardó otra vez: ábrelo en el Administrador de gastos para corregirlo.");
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }
 
             // 1. Guardar el gasto principal
@@ -389,8 +413,16 @@
             procesarArchivosSubidos($db, $id_gasto);
 
+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$id_gasto);
+
             // 4. Si todo salió bien, confirmar la transacción
             $db->commit();
             echo json_encode(['status' => 'success', 'message' => 'Gasto guardado exitosamente.', 'id_gasto' => $id_gasto]);
 
+        } catch (DomainException $e) {
+            // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+            if ($db->inTransaction()) {
+                $db->rollBack();
+            }
+            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
         } catch (Throwable $e) {
             // Si algo falló en cualquier punto, revertir todo
@@ -404,4 +436,10 @@
     break;
     
+    case 'getEnvioUnico':
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        header("Content-Type: application/json; charset=utf-8");
+        echo json_encode(['status' => 'success', 'activo' => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+    break;
+
     case 'deleteExpense':
         header("Content-Type: application/json; charset=utf-8");
```
