# `new_tripsv2.php` y `formularios.php`: un reintento no duplica

Entregados el 2026-12-26 en `../subir-viajes-y-diesel-sin-duplicar-2026-12-26/`. Usan la misma
clase que gastos (`envio_unico.php`) y la tabla `envios_unicos` del SQL 041.

- **`new_tripsv2.php`, `op=Alta`**, y **`formularios.php`, `op=add_manual_diesel`**, aceptan
  `clave_envio`, que es opcional. Sin ella no cambia nada.
- Misma clave y mismos datos: responde `success` con `ya_existia: true` y no guarda.
- Misma clave con otros datos: responde `status: error` con el motivo, en HTTP 200.
- En viajes, el número (`trip_number`) no entra en la comparación, porque lo propone el sistema.
- `op=getEnvioUnico` solo lee y dice si la protección está activa.

## `new_tripsv2.php`

```diff
@@ -11,6 +11,12 @@
 
 // Asegúrate que la ruta a tu archivo de conexión sea correcta
 include_once 'conexion.php';
+
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
 
 // --- Ruta para guardar archivos ---
 define('UPLOAD_DIR', 'Uploads/Trips/');
@@ -413,6 +419,33 @@
             error_log("Iniciando transacción para Alta...");
             $db->beginTransaction();
 
+            // Solo la app nueva manda clave. Sin ella, nada de esto se ejecuta.
+            // El número de viaje no entra en la comparación: lo propone el sistema y puede cambiar entre intentos.
+            $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $camposEnvio = [];
+                foreach (['team_id', 'driver_id', 'driver_id_second', 'truck_id', 'caja_id', 'caja_externa_id', 'country_code', 'trip_year', 'is_transnational', 'transnational_number', 'movement_number', 'return_date', 'etapas'] as $campo) {
+                    $camposEnvio[$campo] = $_POST[$campo] ?? null;
+                }
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'viaje', EnvioUnico::huella($camposEnvio));
+
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $stmtYa = $db->prepare("SELECT trip_stage_id FROM trip_stages WHERE trip_id = ? ORDER BY stage_number");
+                    $stmtYa->execute([$envio['id']]);
+                    $etapasYa = $stmtYa->fetchAll(PDO::FETCH_COLUMN);
+                    $db->rollBack();
+                    echo json_encode(['status' => 'success', 'message' => 'El viaje ya se había guardado.', 'trip_id' => $envio['id'], 'etapa_ids' => $etapasYa, 'ya_existia' => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    $stmtYa = $db->prepare("SELECT trip_number FROM trips WHERE trip_id = ?");
+                    $stmtYa->execute([$envio['id']]);
+                    $numeroYa = $stmtYa->fetchColumn();
+                    throw new DomainException('Este viaje ya se guardó' . ($numeroYa ? " con el número {$numeroYa}" : '') . ', pero con otros datos. No se guardó otra vez: ábrelo en el Administrador de viajes para corregirlo.');
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }
+
             // 1. Crear Viaje Principal 
             $stmt = $db->prepare("
                 CALL create_trip_header(
@@ -588,6 +621,8 @@
             if ($caja_id && !empty($caja_id)) { if (!actualizarEstadoRecurso($db, 'caja', $caja_id, 0)) $resourcesUpdated = false; }
             if ($caja_externa_id && !empty($caja_externa_id)) { if (!actualizarEstadoRecurso($db, 'caja_externa', $caja_externa_id, 0)) $resourcesUpdated = false; }
             
+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, $trip_id);
+
             // 4. Confirmar Transacción
             $db->commit();
 
@@ -600,15 +635,35 @@
                 'etapa_ids' => $created_stage_ids 
             ]);
 
+        } catch (DomainException $e) {
+            // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+            if ($db->inTransaction()) {
+                $db->rollBack();
+            }
+            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
         } catch (Exception $e) {
             if ($db->inTransaction()) {
                 $db->rollBack();
             }
+            // Por si algo confirmó la clave a medias: el viaje no quedó, así que se puede volver a intentar.
+            if (!empty($claveEnvio)) {
+                try {
+                    $db->prepare("DELETE FROM envios_unicos WHERE clave = ? AND id_registro IS NULL")->execute([$claveEnvio]);
+                } catch (Throwable $sinTabla) {
+                }
+            }
             http_response_code(500); 
             echo json_encode(['status' => 'error', 'message' => 'Error interno del servidor: ' . $e->getMessage()]);
         }
         exit();
         break; // Fin de Alta
+
+    case 'getEnvioUnico':
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        header("Content-Type: application/json; charset=utf-8");
+        echo json_encode(['status' => 'success', 'activo' => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+        exit();
+        break;
       
     // Orígenes (ciudades) de Up Coming/Despacho  
     case 'get_origenes':
```

## `formularios.php`

```diff
@@ -11,6 +11,12 @@
 
 include_once 'conexion.php';
 
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $option = $_POST['op'] ?? '';
 
 switch ($option) {
@@ -1035,6 +1041,24 @@
             $created_by = $_POST['created_by'] ?? 'Administración';
 
             if (!$trip_id) throw new Exception("ID de viaje es obligatorio.");
+
+            // Solo la app nueva manda clave. Sin ella, nada de esto se ejecuta.
+            $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'diesel', EnvioUnico::huella([
+                    $trip_id, $odometro, $galones, $monto, $estado, $fleetone, $periodo, $_POST['fecha'] ?? '',
+                ]));
+
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(["status" => "success", "message" => "La carga ya se había guardado.", "ya_existia" => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException("Esta carga ya se guardó, pero con otros datos. No se guardó otra vez: búscala en la lista de este viaje para corregirla.");
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }
 
             $stmtD = $db->prepare("SELECT driver_id FROM trips WHERE trip_id = :trip_id");
             $stmtD->execute([':trip_id' => $trip_id]);
@@ -1073,13 +1097,27 @@
                 }
             }
 
+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$new_id);
+
             $db->commit();
             echo json_encode(["status" => "success", "message" => "Registro manual creado exitosamente."]);
+        } catch (DomainException $e) {
+            // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+            if (isset($db) && $db->inTransaction()) $db->rollBack();
+            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
         } catch (Exception $e) {
             if (isset($db) && $db->inTransaction()) $db->rollBack();
             http_response_code(500);
             echo json_encode(["status" => "error", "message" => $e->getMessage()]);
         }
+        exit();
+    break;
+
+    case 'getEnvioUnico':
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        header("Content-Type: application/json; charset=utf-8");
+        $db = (new Conexion())->getConnection();
+        echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
         exit();
     break;
 
```

