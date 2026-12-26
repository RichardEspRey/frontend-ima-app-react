# Órdenes, pendientes, programación y cajas externas: un reintento no duplica

Entregados el 2026-12-26 en `../subir-ordenes-programacion-cajas-sin-duplicar-2026-12-26/`. Usan la
clase `envio_unico.php` y la tabla `envios_unicos` del SQL 041. `mtto.php` completo está en
esta misma carpeta.

- Aceptan `clave_envio`, que es opcional: `mtto.php` (`crearOrden`, `crearPendiente`),
  `service_order.php` (`AltaOrden`), `Programacion_viajes.php` (`insert`) y `caja_externa.php`
  (`Alta`). Sin ella no cambia nada.
- Misma clave y mismos datos: responde `success` con el id y `ya_existia: true`, y no guarda.
- Misma clave con otros datos: responde `status: error` con el motivo, en HTTP 200.
- `crearOrden` con `id_gasto_origen` sigue usando `mtto_gasto_orden`, como antes.
- `op=getEnvioUnico` solo lee y dice si la protección está activa.

## `mtto.php`

```diff
@@ -34,6 +34,12 @@
 
 include_once 'conexion.php';
 
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 header("Content-Type: application/json");
 
 $op = $_POST['op'] ?? '';
@@ -478,6 +484,30 @@
                 http_response_code(400);
                 echo json_encode(['status' => 'error', 'message' => 'El operador o la fecha de enviado no son válidos.']);
                 break;
+            }
+
+            // Solo la app nueva manda clave. Sin ella se guarda como siempre, sin transacción.
+            $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $db->beginTransaction();
+                try {
+                    $envio = EnvioUnico::apartar($db, $claveEnvio, 'pendiente_mtto', EnvioUnico::huella([
+                        $unidad_tipo, $unidad_id, $descripcion, $driver_id, $fecha_reporte,
+                    ]));
+                    if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                        throw new DomainException('Esta reparación ya se guardó, pero con otros datos. No se guardó otra vez: búscala en pendientes.');
+                    }
+                } catch (DomainException $e) {
+                    $db->rollBack();
+                    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
+                    break;
+                }
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(['status' => 'success', 'id' => $envio['id'], 'ya_existia' => true]);
+                    break;
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
             }
 
             $stmt = $db->prepare("
@@ -496,9 +526,18 @@
                 ':usuario'       => $id_usuario ?: null,
             ]);
 
-            echo json_encode(['status' => 'success', 'id' => (int)$db->lastInsertId()]);
+            $id_punto = (int)$db->lastInsertId();
+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, $id_punto);
+            if ($db->inTransaction()) $db->commit();
+
+            echo json_encode(['status' => 'success', 'id' => $id_punto]);
             break;
 
+        case 'getEnvioUnico':
+            // Solo lee: dice si la protección contra duplicados quedó instalada.
+            echo json_encode(['status' => 'success', 'activo' => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+            break;
+
         case 'actualizarPendiente':
             $id = $_POST['id'] ?? '';
             $driver_id = $_POST['driver_id'] ?? '';
@@ -660,7 +699,24 @@
                             $nombre = trim($servicio['tipo_reparacion'] ?? '');
                             throw new DomainException("La reparación «{$nombre}» ya no está en pendientes. Quítala de la orden y vuelve a guardar.");
                         }
+                    }
+                }
+
+                // Las que nacen de un gasto ya se protegen arriba, con `mtto_gasto_orden`.
+                $claveOrden = $id_gasto_origen === null && class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+                if ($claveOrden !== '') {
+                    $envio = EnvioUnico::apartar($db, $claveOrden, 'orden_mtto', EnvioUnico::huella([
+                        $unidad_tipo, $unidad_id, $fecha, $_POST['tipo_cambio'] ?? '', $_POST['servicios'] ?? '',
+                    ]));
+                    if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                        $db->rollBack();
+                        echo json_encode(['status' => 'success', 'id_orden' => $envio['id'], 'conceptos' => [], 'ya_existia' => true]);
+                        break;
+                    }
+                    if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                        throw new DomainException("La orden ya se guardó como #{$envio['id']}, pero con otros datos. No se guardó otra vez: ábrela para corregirla.");
                     }
+                    if ($envio['estado'] !== EnvioUnico::NUEVO) $claveOrden = '';
                 }
 
                 $stmt = $db->prepare("
@@ -799,6 +855,8 @@
                     ]);
                 }
 
+                if ($claveOrden !== '') EnvioUnico::anotar($db, $claveOrden, $id_orden);
+
                 $db->commit();
                 echo json_encode([
                     'status' => 'success',
```

## `service_order.php`

```diff
@@ -7,7 +7,13 @@
 
 include_once 'conexion.php';
 
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
 
+
 function disminuirStockArticulo($pdo, $id_articulo, $cantidad_a_restar) {
     $stmt_check = $pdo->prepare("SELECT cantidad_stock FROM articulos_inventario WHERE id_articulo = ? FOR UPDATE");
     $stmt_check->execute([$id_articulo]);
@@ -82,6 +88,23 @@
     try {
         $db->beginTransaction();
 
+        // Solo la app nueva manda clave. Sin ella, nada de esto se ejecuta.
+        $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+        if ($claveEnvio !== '') {
+            $envio = EnvioUnico::apartar($db, $claveEnvio, 'orden_servicio', EnvioUnico::huella([
+                $truck_id, $fecha, $_POST['tipo_cambio'] ?? '', $_POST['servicios'] ?? '',
+            ]));
+            if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                $db->rollBack();
+                echo json_encode(['status' => 'success', 'message' => 'La orden ya se había guardado.', 'id_orden' => $envio['id'], 'ya_existia' => true]);
+                break;
+            }
+            if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                throw new DomainException("La orden ya se guardó con el folio {$envio['id']}, pero con otros datos. No se guardó otra vez: ábrela para corregirla.");
+            }
+            if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+        }
+
         /* 1) Insertar orden */
         $sql_orden = "INSERT INTO ordenes_servicio (fecha_orden, truck_id, tipo_cambio) VALUES (?, ?, ?)";
         $stmt_orden = $db->prepare($sql_orden);
@@ -146,12 +169,18 @@
             }
         }
 
+        if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, $id_orden);
+
         $db->commit();
         echo json_encode([
             'status' => 'success',
             'message' => 'Orden de servicio creada exitosamente.',
             'id_orden' => $id_orden
         ]);
+    } catch (DomainException $e) {
+        // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+        if ($db->inTransaction()) { $db->rollBack(); }
+        echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
     } catch (Exception $e) {
         if ($db->inTransaction()) { $db->rollBack(); }
         http_response_code(500);
@@ -174,6 +203,12 @@
     default:
         http_response_code(400);
         echo json_encode(['status' => 'error', 'message' => 'Operación no válida.']);
+        break;
+
+    case 'getEnvioUnico':
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        header("Content-Type: application/json");
+        echo json_encode(['status' => 'success', 'activo' => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
         break;
 
     case 'getOrderById':
```

## `Programacion_viajes.php`

```diff
@@ -12,6 +12,12 @@
 
 include_once 'conexion.php';
 
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $op = $_POST['op'] ?? '';
 
 switch ($op) {
@@ -86,6 +92,29 @@
 
             // Esto permite que PDO genere excepciones reales
             $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
+
+            // Solo la app nueva manda clave. Sin ella se guarda como siempre, sin transacción.
+            $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $db->beginTransaction();
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'programacion', EnvioUnico::huella([
+                    $driver_id, $truck_id, $caja_id, $caja_externa_id, $company_id, $destino, $salida,
+                ]));
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode([
+                        "status"     => "success",
+                        "message"    => "La programación ya estaba guardada; no se duplicó",
+                        "id"         => $envio['id'],
+                        "ya_existia" => true
+                    ], JSON_UNESCAPED_UNICODE);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException('Esta programación ya se guardó, pero con otros datos. No se guardó otra vez: búscala en la lista para corregirla.');
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }
 
             $stmt = $db->prepare("
                 INSERT INTO programacion_trips (
@@ -152,6 +181,8 @@
             $stmt->execute();
 
             $idInsertado = $db->lastInsertId();
+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$idInsertado);
+            if ($db->inTransaction()) $db->commit();
 
             http_response_code(201);
 
@@ -163,6 +194,12 @@
 
             exit();
 
+        } catch (DomainException $e) {
+            // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+            if ($db->inTransaction()) $db->rollBack();
+            echo json_encode(["status" => "error", "message" => $e->getMessage()], JSON_UNESCAPED_UNICODE);
+            exit();
+
         } catch (PDOException $e) {
             http_response_code(500);
 
@@ -188,6 +225,13 @@
 
     break;
 
+    case 'getEnvioUnico':
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        $db = (new Conexion())->getConnection();
+        echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+        exit();
+    break;
+
     case 'getAll':
         $database = new Conexion();
         $db = $database->getConnection();
```

## `caja_externa.php`

```diff
@@ -11,6 +11,12 @@
 
 include_once 'conexion.php';
 
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $option = $_POST['op'] ?? ''; // Asegurar que 'op' est茅 definido
 
 switch ($option) {
@@ -28,6 +34,35 @@
         $database = new Conexion();
         $db = $database->getConnection();
 
+        // Solo la app nueva manda clave. Sin ella se guarda como siempre, sin transacción.
+        $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+        if ($claveEnvio !== '') {
+            $db->beginTransaction();
+            try {
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'caja_externa', EnvioUnico::huella([
+                    $no_caja, $no_vin, $modelo, $anio, $placas, $estado,
+                ]));
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException('Esta caja externa ya se guardó, pero con otros datos. No se guardó otra vez: búscala en la lista de cajas externas.');
+                }
+            } catch (DomainException $e) {
+                $db->rollBack();
+                echo json_encode(["status" => "error", "message" => $e->getMessage()]);
+                exit();
+            }
+            if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                $db->rollBack();
+                echo json_encode([
+                    "status" => "success",
+                    "message" => "La caja externa ya se había guardado.",
+                    "caja" => ["caja_externa_id" => $envio['id']],
+                    "ya_existia" => true
+                ]);
+                exit();
+            }
+            if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+        }
+
         // Preparar la consulta
         $query = "CALL crud_caja_externa('I',null,:no_caja,:no_vin,:modelo,:anio, :placas, :estado, null)";
         $stmt = $db->prepare($query);  
@@ -41,6 +76,9 @@
         // Ejecutar la consulta
         if ($stmt->execute()) {
             $row = $stmt->fetch(PDO::FETCH_ASSOC);
+            $stmt->closeCursor();
+            if ($claveEnvio !== '' && $row) EnvioUnico::anotar($db, $claveEnvio, (int)$row['caja_externa_id']);
+            if ($db->inTransaction()) $db->commit();
             
             if ($row) {
                 echo json_encode([
@@ -61,6 +99,14 @@
         exit();
     break;
     
+     case 'getEnvioUnico':
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        header("Content-Type: application/json");
+        $db = (new Conexion())->getConnection();
+        echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+        exit();
+    break;
+
      case 'getCajasExternasActivas':
         header("Content-Type: application/json");
         $database = new Conexion();
```
