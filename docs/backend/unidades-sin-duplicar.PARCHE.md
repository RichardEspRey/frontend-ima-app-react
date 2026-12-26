# Conductores, camiones y cajas: un reintento no duplica

Entregados el 2026-12-26 en `../subir-conductores-camiones-cajas-sin-duplicar-2026-12-26/`. Usan la
clase `envio_unico.php` y la tabla `envios_unicos` del SQL 041.

- Aceptan `clave_envio`, que es opcional y solo cuenta en el alta: `drivers_v2.php` (`saveDriver`),
  `trucks_v2.php` (`saveTruck`) y `cajas_v2.php` (`saveTrailer`). Sin ella, y al editar, no cambia nada.
- Misma clave y mismos datos, archivos incluidos: responde `success` con `ya_existia: true` y no guarda.
- Misma clave con otros datos: responde `status: error` con el motivo, en HTTP 200.
- `op=getEnvioUnico` solo lee y dice si la protección está activa.
- Los archivos van en ASCII: los acentos se escriben `\u{f3}` para que el editor de cPanel no los dañe.

## `drivers_v2.php`

```diff
@@ -9,6 +9,13 @@
 }

 include_once 'conexion.php';
+
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $option = $_POST['op'] ?? '';

 try {
@@ -17,9 +24,9 @@

     switch ($option) {

-        // 1. OBTENER TODO (Catálogo + Choferes + Sus Documentos)
+        // 1. OBTENER TODO (Catalogo + Choferes + Sus Documentos)
         case 'getInitData':
-        // A) Obtenemos la configuración dinámica
+        // A) Obtenemos la configuracion dinamica
         $stmtConfig = $db->query("SELECT * FROM cat_drivers_requisitos WHERE activo = 1 ORDER BY categoria, label ASC");
         $requisitos = $stmtConfig->fetchAll(PDO::FETCH_ASSOC);

@@ -51,7 +58,7 @@
         ]);
         break;

-        // 2. CREAR UN NUEVO CAMPO DINÁMICO (Configuración)
+        // 2. CREAR UN NUEVO CAMPO DINAMICO (Configuracion)
         case 'addConfig':
             $label = $_POST['label'] ?? '';
             $categoria = $_POST['categoria'] ?? 'Personales';
@@ -67,7 +74,7 @@
             echo json_encode(["status" => "success"]);
             break;

-        // 3. ELIMINAR/OCULTAR CAMPO DINÁMICO
+        // 3. ELIMINAR/OCULTAR CAMPO DINAMICO
         case 'deleteConfig':
             $key_name = $_POST['key_name'] ?? '';
             $stmt = $db->prepare("UPDATE cat_drivers_requisitos SET activo = 0 WHERE key_name = ?");
@@ -79,6 +86,24 @@
         case 'saveDriver':
             $db->beginTransaction();
             $driver_id = $_POST['driver_id'] ?? '';
+            // Solo la app nueva manda clave, y solo al dar de alta. Sin ella se guarda como siempre.
+            $claveEnvio = !$driver_id && class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $camposEnvio = $_POST;
+                unset($camposEnvio['op'], $camposEnvio['clave_envio']);
+                ksort($camposEnvio);
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'conductor', EnvioUnico::huella($camposEnvio));
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(["status" => "success", "message" => "Este conductor ya estaba guardado.", "ya_existia" => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException("Este conductor ya se guard\u{f3}, pero con otros datos. No se guard\u{f3} otra vez: \u{e1}brelo desde la lista para corregirlo.");
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }
+

             // A) Guardar datos base en tabla drivers
             $nombre = $_POST['nombre'] ?? '';
@@ -94,13 +119,13 @@
                 $stmt = $db->prepare($query);
                 $stmt->execute([$nombre, $fecha_nacimiento, $fecha_ingreso, $curp, $rfc, $phone_mex, $phone_usa]);
                 $driver_id = $db->lastInsertId();
-            } else { // ES EDICIÓN
+            } else { // ES EDICION
                 $query = "UPDATE drivers SET nombre=?, fecha_nacimiento=?, fecha_ingreso=?, curp=?, rfc=?, phone_mex=?, phone_usa=? WHERE driver_id=?";
                 $stmt = $db->prepare($query);
                 $stmt->execute([$nombre, $fecha_nacimiento, $fecha_ingreso, $curp, $rfc, $phone_mex, $phone_usa, $driver_id]);
             }

-            // B) Guardar Documentos Dinámicos
+            // B) Guardar Documentos Dinamicos
             $reqs = $db->query("SELECT * FROM cat_drivers_requisitos WHERE activo=1")->fetchAll(PDO::FETCH_ASSOC);

             $directorio = 'Uploads/Drivers/';
@@ -112,7 +137,7 @@
                 $texto = isset($_POST["text_$k"]) && $_POST["text_$k"] !== '' ? $_POST["text_$k"] : null;
                 $newFileUrl = null;

-                // Si subió archivo nuevo
+                // Si subio archivo nuevo
                 if (isset($_FILES["file_$k"]) && $_FILES["file_$k"]['error'] === UPLOAD_ERR_OK) {
                     $ext = pathinfo($_FILES["file_$k"]['name'], PATHINFO_EXTENSION);
                     $nombreUnico = $k . '_' . $driver_id . '_' . time() . '.' . $ext;
@@ -121,9 +146,9 @@
                     $newFileUrl = $rutaDestino;
                 }

-                // Checamos si mandó algo (texto, fecha, o archivo)
+                // Checamos si mando algo (texto, fecha, o archivo)
                 if ($fecha !== null || $texto !== null || $newFileUrl !== null) {
-                    // Rescatar URL vieja si no subió archivo nuevo
+                    // Rescatar URL vieja si no subio archivo nuevo
                     $stmtOld = $db->prepare("SELECT url_pdf FROM drivers_documents WHERE driver_id=? AND tipo_documento=? AND status=1 LIMIT 1");
                     $stmtOld->execute([$driver_id, $k]);
                     $old = $stmtOld->fetch(PDO::FETCH_ASSOC);
@@ -137,6 +162,8 @@
                 }
             }

+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$driver_id);
+
             $db->commit();
             echo json_encode(["status" => "success"]);
             break;
@@ -188,8 +215,8 @@
               $req_user_type = strtolower($_POST['user_type'] ?? '');
               if ($req_user_type !== 'admin') {
                   http_response_code(403);
-                  echo json_encode(['status' => 'error', 'message' => 'Solo un administrador puede cambiar la configuración de
-          columnas.']);
+                  echo json_encode(['status' => 'error', 'message' => "Solo un administrador puede cambiar la configuraci\u{f3}n de
+          columnas."]);
                   exit();
               }
           $key_name = $_POST['key_name'] ?? '';
@@ -207,9 +234,18 @@
           }
           break;

+        case 'getEnvioUnico':
+            // Solo lee: dice si la proteccion contra duplicados quedo instalada.
+            echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+            break;
+
         default:
-            echo json_encode(["status" => "error", "message" => "Operación no válida"]);
+            echo json_encode(["status" => "error", "message" => "Operaci\u{f3}n no v\u{e1}lida"]);
     }
+} catch (DomainException $e) {
+    // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+    if (isset($db) && $db->inTransaction()) $db->rollBack();
+    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
 } catch (Exception $e) {
     if (isset($db) && $db->inTransaction()) $db->rollBack();
     http_response_code(500);
```

## `trucks_v2.php`

```diff
@@ -9,6 +9,13 @@
 }

 include_once 'conexion.php';
+
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $option = $_POST['op'] ?? '';

 try {
@@ -17,9 +24,9 @@

     switch ($option) {

-        // 1. OBTENER TODO (Catálogo + Camiones + Sus Documentos)
+        // 1. OBTENER TODO (Catalogo + Camiones + Sus Documentos)
         case 'getInitData':
-            // A) Obtenemos la configuración dinámica
+            // A) Obtenemos la configuracion dinamica
             $stmtConfig = $db->query("SELECT * FROM cat_trucks_requisitos WHERE activo = 1 ORDER BY categoria DESC, label ASC");
             $requisitos = $stmtConfig->fetchAll(PDO::FETCH_ASSOC);

@@ -37,7 +44,7 @@
                 $docsByTruck[$doc['truck_id']][$doc['tipo_documento']] = $doc;
             }

-            // Anidamos los docs dentro de cada camión
+            // Anidamos los docs dentro de cada camion
             foreach ($trucks as &$truck) {
                 $truck['docs'] = $docsByTruck[$truck['truck_id']] ?? [];
             }
@@ -49,7 +56,7 @@
             ]);
             break;

-        // 2. CREAR UN NUEVO CAMPO DINÁMICO (Configuración)
+        // 2. CREAR UN NUEVO CAMPO DINAMICO (Configuracion)
         case 'addConfig':
             $label = $_POST['label'] ?? '';
             $categoria = $_POST['categoria'] ?? 'USA';
@@ -65,7 +72,7 @@
             echo json_encode(["status" => "success"]);
             break;

-        // 3. ELIMINAR/OCULTAR CAMPO DINÁMICO
+        // 3. ELIMINAR/OCULTAR CAMPO DINAMICO
         case 'deleteConfig':
             $key_name = $_POST['key_name'] ?? '';
             $stmt = $db->prepare("UPDATE cat_trucks_requisitos SET activo = 0 WHERE key_name = ?");
@@ -73,10 +80,28 @@
             echo json_encode(["status" => "success"]);
             break;

-        // 4. GUARDAR CAMIÓN Y SUS DOCUMENTOS DE UN GOLPE
+        // 4. GUARDAR CAMION Y SUS DOCUMENTOS DE UN GOLPE
         case 'saveTruck':
             $db->beginTransaction();
             $truck_id = $_POST['truck_id'] ?? '';
+            // Solo la app nueva manda clave, y solo al dar de alta. Sin ella se guarda como siempre.
+            $claveEnvio = !$truck_id && class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $camposEnvio = $_POST;
+                unset($camposEnvio['op'], $camposEnvio['clave_envio']);
+                ksort($camposEnvio);
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'camion', EnvioUnico::huella($camposEnvio));
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(["status" => "success", "message" => "Este cami\u{f3}n ya estaba guardado.", "ya_existia" => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException("Este cami\u{f3}n ya se guard\u{f3}, pero con otros datos. No se guard\u{f3} otra vez: \u{e1}brelo desde la lista para corregirlo.");
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }
+

             // A) Guardar datos base en tabla trucks
             $unidad = $_POST['unidad'] ?? '';
@@ -92,13 +117,13 @@
                 $stmt = $db->prepare($query);
                 $stmt->execute([$unidad, $placa_mex, $placa_eua, $modelo, $marca, $numero_vin, $tag]);
                 $truck_id = $db->lastInsertId();
-            } else { // ES EDICIÓN
+            } else { // ES EDICION
                 $query = "UPDATE trucks SET unidad=?, Placa_MEX=?, Placa_EUA=?, Modelo=?, Marca_camion=?, Numero_VIN=?, Tag=? WHERE truck_id=?";
                 $stmt = $db->prepare($query);
                 $stmt->execute([$unidad, $placa_mex, $placa_eua, $modelo, $marca, $numero_vin, $tag, $truck_id]);
             }

-            // B) Guardar Documentos Dinámicos
+            // B) Guardar Documentos Dinamicos
             $reqs = $db->query("SELECT * FROM cat_trucks_requisitos WHERE activo=1")->fetchAll(PDO::FETCH_ASSOC);

             $directorio = 'Uploads/Trucks/';
@@ -110,7 +135,7 @@
                 $texto = isset($_POST["text_$k"]) && $_POST["text_$k"] !== '' ? $_POST["text_$k"] : null;
                 $newFileUrl = null;

-                // Si subió archivo nuevo
+                // Si subio archivo nuevo
                 if (isset($_FILES["file_$k"]) && $_FILES["file_$k"]['error'] === UPLOAD_ERR_OK) {
                     $ext = pathinfo($_FILES["file_$k"]['name'], PATHINFO_EXTENSION);
                     $nombreUnico = $k . '_' . $truck_id . '_' . time() . '.' . $ext;
@@ -119,9 +144,9 @@
                     $newFileUrl = $rutaDestino;
                 }

-                // Checamos si mandó algo (texto, fecha, o archivo)
+                // Checamos si mando algo (texto, fecha, o archivo)
                 if ($fecha !== null || $texto !== null || $newFileUrl !== null) {
-                    // Rescatar URL vieja si no subió archivo nuevo
+                    // Rescatar URL vieja si no subio archivo nuevo
                     $stmtOld = $db->prepare("SELECT url_pdf FROM truck_documents WHERE truck_id=? AND tipo_documento=? AND status=1 LIMIT 1");
                     $stmtOld->execute([$truck_id, $k]);
                     $old = $stmtOld->fetch(PDO::FETCH_ASSOC);
@@ -135,6 +160,8 @@
                 }
             }

+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$truck_id);
+
             $db->commit();
             echo json_encode(["status" => "success"]);
             break;
@@ -150,8 +177,8 @@
       $req_user_type = strtolower($_POST['user_type'] ?? '');
       if ($req_user_type !== 'admin') {
           http_response_code(403);
-          echo json_encode(['status' => 'error', 'message' => 'Solo un administrador puede cambiar la configuración de
-  columnas.']);
+          echo json_encode(['status' => 'error', 'message' => "Solo un administrador puede cambiar la configuraci\u{f3}n de
+  columnas."]);
           exit();
       }
       $key_name = $_POST['key_name'] ?? '';
@@ -169,9 +196,18 @@
       }
       break;

+        case 'getEnvioUnico':
+            // Solo lee: dice si la proteccion contra duplicados quedo instalada.
+            echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+            break;
+
         default:
-            echo json_encode(["status" => "error", "message" => "Operación no válida"]);
+            echo json_encode(["status" => "error", "message" => "Operaci\u{f3}n no v\u{e1}lida"]);
     }
+} catch (DomainException $e) {
+    // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+    if (isset($db) && $db->inTransaction()) $db->rollBack();
+    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
 } catch (Exception $e) {
     if (isset($db) && $db->inTransaction()) $db->rollBack();
     http_response_code(500);
```

## `cajas_v2.php`

```diff
@@ -9,6 +9,13 @@
 }

 include_once 'conexion.php';
+
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $option = $_POST['op'] ?? '';

 try {
@@ -17,7 +24,7 @@

     switch ($option) {

-        // 1. OBTENER TODO (Catálogo + Cajas + Sus Documentos)
+        // 1. OBTENER TODO (Catalogo + Cajas + Sus Documentos)
         case 'getInitData':
             $stmtConfig = $db->query("SELECT * FROM cat_cajas_requisitos WHERE activo = 1 ORDER BY categoria DESC, label ASC");
             $requisitos = $stmtConfig->fetchAll(PDO::FETCH_ASSOC);
@@ -64,6 +71,24 @@
         case 'saveTrailer':
             $db->beginTransaction();
             $caja_id = $_POST['caja_id'] ?? '';
+            // Solo la app nueva manda clave, y solo al dar de alta. Sin ella se guarda como siempre.
+            $claveEnvio = !$caja_id && class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $camposEnvio = $_POST;
+                unset($camposEnvio['op'], $camposEnvio['clave_envio']);
+                ksort($camposEnvio);
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'caja', EnvioUnico::huella($camposEnvio));
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(["status" => "success", "message" => "Esta caja ya estaba guardada.", "ya_existia" => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException("Esta caja ya se guard\u{f3}, pero con otros datos. No se guard\u{f3} otra vez: \u{e1}brela desde la lista para corregirla.");
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }
+

             $no_caja = $_POST['no_caja'] ?? '';
             $no_placa = $_POST['no_placa'] ?? '';
@@ -74,7 +99,7 @@
                 $query = "INSERT INTO caja (no_caja, no_placa, estado_placa, no_vin, status, activo) VALUES (?,?,?,?,1,1)";
                 $db->prepare($query)->execute([$no_caja, $no_placa, $estado_placa, $no_vin]);
                 $caja_id = $db->lastInsertId();
-            } else { // ES EDICIÓN
+            } else { // ES EDICION
                 $query = "UPDATE caja SET no_caja=?, no_placa=?, estado_placa=?, no_vin=? WHERE caja_id=?";
                 $db->prepare($query)->execute([$no_caja, $no_placa, $estado_placa, $no_vin, $caja_id]);
             }
@@ -110,6 +135,8 @@
                 }
             }

+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$caja_id);
+
             $db->commit();
             echo json_encode(["status" => "success"]);
             break;
@@ -120,9 +147,18 @@
             echo json_encode(["status" => "success"]);
             break;

+        case 'getEnvioUnico':
+            // Solo lee: dice si la proteccion contra duplicados quedo instalada.
+            echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+            break;
+
         default:
-            echo json_encode(["status" => "error", "message" => "Operación no válida"]);
+            echo json_encode(["status" => "error", "message" => "Operaci\u{f3}n no v\u{e1}lida"]);
     }
+} catch (DomainException $e) {
+    // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+    if (isset($db) && $db->inTransaction()) $db->rollBack();
+    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
 } catch (Exception $e) {
     if (isset($db) && $db->inTransaction()) $db->rollBack();
     http_response_code(500);
```
