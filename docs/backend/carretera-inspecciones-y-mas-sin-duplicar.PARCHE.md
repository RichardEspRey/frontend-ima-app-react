# Carretera, inspecciones, personal, afinaciones y cotizaciones: un reintento no duplica

Entregados el 2026-12-26 en `../subir-carretera-inspecciones-y-mas-sin-duplicar-2026-12-26/`. Usan la
clase `envio_unico.php` y la tabla `envios_unicos` del SQL 041.

- Aceptan `clave_envio`, que es opcional: `roadside_repairs.php` e `inspecciones.php` (`save` sin
  id), `personal_admin.php` (`add`), `afinaciones.php` (`reset_counter`) y `Cotizaciones.php`
  (`guardar`). Sin ella, y al editar, no cambia nada.
- Misma clave y mismos datos: responde `success` con `ya_existia: true` y no guarda.
- Misma clave con otros datos: responde `status: error` con el motivo, en HTTP 200.
- `op=getEnvioUnico` solo lee y dice si la protección está activa.

## `roadside_repairs.php`

```diff
@@ -165,6 +165,12 @@
 header("Access-Control-Allow-Methods: POST");

 include_once 'conexion.php';
+
+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}

 $op = $_POST['op'] ?? '';

@@ -263,6 +269,25 @@
             $costo_refacciones = $_POST['costo_refacciones'];
             $tiene_fecha  = array_key_exists('fecha_suceso', $_POST);
             $fecha_suceso = ($tiene_fecha && $_POST['fecha_suceso'] !== '') ? $_POST['fecha_suceso'] : null;
+
+            // Solo la app nueva manda clave, y solo al dar de alta. Sin ella se guarda como siempre.
+            $claveEnvio = $id_reparacion ? '' : (class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '');
+            if ($claveEnvio !== '') {
+                $db->beginTransaction();
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'reparacion_ruta', EnvioUnico::huella([
+                    $truck_id, $trip_id, $operador, $ciudad, $estado, $fallo, $tipo_reparacion,
+                    $comentarios, $costo_reparacion, $costo_refacciones, $fecha_suceso,
+                ]));
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(["status" => "success", "message" => "La reparación ya se había guardado.", "ya_existia" => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException('Esta reparación ya se guardó, pero con otros datos. No se guardó otra vez: ábrela desde la lista para corregirla.');
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }

             if ($id_reparacion) {
                 $set_fecha = $tiene_fecha ? ", fecha_suceso = :fecha_suceso" : "";
@@ -318,9 +343,17 @@
                 }
             }

+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$last_id);
+            if ($db->inTransaction()) $db->commit();
+
             echo json_encode(["status" => "success", "message" => "Guardado correctamente"]);
             break;

+        case 'getEnvioUnico':
+            // Solo lee: dice si la protección contra duplicados quedó instalada.
+            echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+            break;
+
         // Elimina UN documento ya guardado (uno por uno desde el modal de edicion).
         // Solo toca la tabla hija roadside_repair_docs: la reparacion nunca se borra.
         case 'delete_doc':
@@ -372,6 +405,7 @@
             echo json_encode(["status" => "error", "message" => "Operación no válida"]);
     }
 } catch (Exception $e) {
+    if (isset($db) && $db->inTransaction()) $db->rollBack();
     echo json_encode(["status" => "error", "message" => $e->getMessage()]);
 }
```

## `inspecciones.php`

```diff
@@ -260,6 +260,12 @@

 include_once 'conexion.php';

+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $op = $_POST['op'] ?? '';

 try {
@@ -417,6 +423,23 @@
             $tipo_violacion = $primer_reporte['tipo_violacion'];
             $comentarios = $primer_reporte['comentarios'] ?? '';
             $id_descripcion_principal = null;
+
+            // Solo la app nueva manda clave, y solo al dar de alta. Sin ella se guarda como siempre.
+            $claveEnvio = $id_inspeccion ? '' : (class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '');
+            if ($claveEnvio !== '') {
+                    $envio = EnvioUnico::apartar($db, $claveEnvio, 'inspeccion', EnvioUnico::huella([
+                    $truck_id, $trip_id, $operador, $ciudad, $estado, $fecha_inspeccion, $multa_ima, $multa_driver, $reportes_json,
+                ]));
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(["status" => "success", "message" => "La inspección ya se había guardado.", "ya_existia" => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException('Esta inspección ya se guardó, pero con otros datos. No se guardó otra vez: ábrela desde la lista para corregirla.');
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }

             // Bucle que inserta/revisa las descripciones en el catalogo
             foreach ($reportes as $rep) {
@@ -497,10 +520,17 @@
                 }
             }

+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$last_id);
+
             $db->commit();
             echo json_encode(["status" => "success", "message" => "Guardado correctamente"]);
             break;

+        case 'getEnvioUnico':
+            // Solo lee: dice si la protección contra duplicados quedó instalada.
+            echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+            break;
+
         // Elimina UN documento ya guardado (uno por uno desde el modal de edicion).
         // Solo toca la tabla hija inspection_docs: la inspeccion y sus reportes no se tocan.
         case 'delete_doc':
```

## `personal_admin.php`

```diff
@@ -13,6 +13,12 @@

 include_once 'conexion.php';

+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $op = $_POST['op'] ?? '';

 try {
@@ -20,7 +26,7 @@
     $db = $database->getConnection();

     if (!isset($db)) {
-        throw new Exception("Fallo de conexi贸n: No se pudo obtener la instancia de la base de datos.");
+        throw new Exception("Fallo de conexión: No se pudo obtener la instancia de la base de datos.");
     }

     if ($op === 'getAll') {
@@ -28,6 +34,24 @@
         echo json_encode(["status" => "success", "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
     }
     elseif ($op === 'add') {
+        // Solo la app nueva manda clave, y solo al dar de alta. Sin ella se guarda como siempre.
+        $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+        if ($claveEnvio !== '') {
+            $db->beginTransaction();
+            $envio = EnvioUnico::apartar($db, $claveEnvio, 'personal', EnvioUnico::huella([
+                $_POST['nombre'], $_POST['puesto'], $_POST['sueldo'], $_POST['frecuencia_pago'], $_POST['tipo_nomina'],
+            ]));
+            if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                $db->rollBack();
+                echo json_encode(["status" => "success", "message" => "Esta persona ya se había guardado.", "ya_existia" => true]);
+                exit();
+            }
+            if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                throw new DomainException('Esta persona ya se guardó, pero con otros datos. No se guardó otra vez: búscala en la lista para corregirla.');
+            }
+            if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+        }
+
         $stmt = $db->prepare("INSERT INTO personal_admin (nombre, puesto, sueldo, frecuencia_pago, tipo_nomina) VALUES (?, ?, ?, ?, ?)");
         $stmt->execute([
             $_POST['nombre'],
@@ -36,8 +60,14 @@
             $_POST['frecuencia_pago'],
             $_POST['tipo_nomina']
         ]);
+        if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$db->lastInsertId());
+        if ($db->inTransaction()) $db->commit();
         echo json_encode(["status" => "success", "message" => "Personal agregado."]);
     }
+    elseif ($op === 'getEnvioUnico') {
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+    }
     elseif ($op === 'update') {
         $stmt = $db->prepare("UPDATE personal_admin SET nombre=?, puesto=?, sueldo=?, frecuencia_pago=?, tipo_nomina=? WHERE id=?");
         $stmt->execute([
@@ -56,14 +86,19 @@
         echo json_encode(["status" => "success", "message" => "Personal eliminado."]);
     }
     else {
-        echo json_encode(["status" => "error", "message" => "Operaci贸n '$op' no reconocida"]);
+        echo json_encode(["status" => "error", "message" => "Operación '$op' no reconocida"]);
     }

+} catch (DomainException $e) {
+    // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+    if ($db->inTransaction()) $db->rollBack();
+    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
 } catch (Throwable $e) {
+    if (isset($db) && $db->inTransaction()) $db->rollBack();
     http_response_code(500);
     echo json_encode([
         "status" => "error",
-        "message" => "Fallo cr铆tico en el servidor: " . $e->getMessage(),
+        "message" => "Fallo crítico en el servidor: " . $e->getMessage(),
         "line" => $e->getLine()
     ]);
 }
```

## `afinaciones.php`

```diff
@@ -10,6 +10,12 @@

 include_once 'conexion.php';

+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $option = $_POST['op'] ?? '';

 switch ($option) {
@@ -183,7 +189,7 @@
         $aceite   = $_POST['porcentaje_aceite'] ?? 0;

         if (empty($truck_id)) {
-            echo json_encode(['status' => 'error', 'message' => 'Falta ID de cami車n']);
+            echo json_encode(['status' => 'error', 'message' => 'Falta ID de camión']);
             exit;
         }

@@ -234,6 +240,23 @@
             $database = new Conexion();
             $db = $database->getConnection();
             $db->beginTransaction();
+
+            // Solo la app nueva manda clave, y solo al dar de alta. Sin ella se guarda como siempre.
+            $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                    $envio = EnvioUnico::apartar($db, $claveEnvio, 'afinacion', EnvioUnico::huella([
+                    $truck_id, $millas, $aceite,
+                ]));
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(['status' => 'success', 'message' => 'La afinación ya se había guardado.', 'ya_existia' => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException('Esta afinación ya se guardó, pero con otros datos. No se guardó otra vez: revísala en el historial.');
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }

             // 1. Guardar Historial
             $sqlHist = "INSERT INTO afinaciones_historial (truck_id, fecha_registro, millas_acumuladas, porcentaje_aceite)
@@ -245,6 +268,8 @@
                 ':aceite'   => $aceite
             ]);

+            if ($claveEnvio !== '') EnvioUnico::anotar($db, $claveEnvio, (int)$db->lastInsertId());
+
             // 2. Buscar el odómetro más reciente para usarlo como nuevo punto de partida
             $queryOdo = "
                 SELECT COALESCE(MAX(d.odometro), 0) as nuevo_base
@@ -267,6 +292,10 @@
             $db->commit();
             echo json_encode(['status' => 'success', 'message' => 'Contador reiniciado correctamente']);

+        } catch (DomainException $e) {
+            // Algo que la persona puede resolver: va sin error 500 para que lea el motivo.
+            if ($db->inTransaction()) $db->rollBack();
+            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
         } catch (Exception $e) {
             $db->rollBack();
             http_response_code(500);
@@ -281,7 +310,7 @@
         $nuevo_total = $_POST['nuevo_total'] ?? 0;

         if (empty($truck_id)) {
-            echo json_encode(['status' => 'error', 'message' => 'Falta ID de cami車n']);
+            echo json_encode(['status' => 'error', 'message' => 'Falta ID de camión']);
             exit;
         }

@@ -355,6 +384,13 @@
         }
         break;

+    case 'getEnvioUnico':
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        header("Content-Type: application/json");
+        $db = (new Conexion())->getConnection();
+        echo json_encode(['status' => 'success', 'activo' => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+        break;
+
     case 'get_history':
         header("Content-Type: application/json");
         try {
@@ -386,7 +422,7 @@
         break;

     default:
-        echo json_encode(['status' => 'error', 'message' => 'Opci車n no v芍lida']);
+        echo json_encode(['status' => 'error', 'message' => 'Opción no válida']);
         break;
 }
 ?>
```

## `Cotizaciones.php`

```diff
@@ -12,6 +12,12 @@
 header("Content-Type: application/json");
 include_once 'conexion.php';

+// Evita registros duplicados. Si el archivo falta o falla, se guarda como siempre.
+try {
+    if (is_file(__DIR__ . '/envio_unico.php')) include_once __DIR__ . '/envio_unico.php';
+} catch (Throwable $e) {
+}
+
 $option = $_REQUEST['op'];

 switch ($option) {
@@ -51,6 +57,26 @@
             $database = new Conexion();
             $db = $database->getConnection();

+            // Solo la app nueva manda clave, y solo al dar de alta. Sin ella se guarda como siempre.
+            $claveEnvio = class_exists('EnvioUnico', false) ? EnvioUnico::clave() : '';
+            if ($claveEnvio !== '') {
+                $db->beginTransaction();
+                $envio = EnvioUnico::apartar($db, $claveEnvio, 'cotizacion', EnvioUnico::huella([
+                    $nombre, $origen_nombre, $origen_lat, $origen_lon, $destino_nombre, $destino_lat, $destino_lon,
+                    $origen_camion_nombre, $origen_camion_lat, $origen_camion_lon,
+                    $millas_viaje, $millas_vacias, $millas_total, $tarifa, $rate, $paradas_json,
+                ]));
+                if ($envio['estado'] === EnvioUnico::REPETIDO) {
+                    $db->rollBack();
+                    echo json_encode(["status" => "success", "message" => "La cotización ya se había guardado.", "nuevo_id" => $envio['id'], "ya_existia" => true]);
+                    exit();
+                }
+                if ($envio['estado'] === EnvioUnico::DISTINTO) {
+                    throw new DomainException('Esta cotización ya se guardó, pero con otros datos. No se guardó otra vez: búscala en el historial.');
+                }
+                if ($envio['estado'] !== EnvioUnico::NUEVO) $claveEnvio = '';
+            }
+
             $sql = "CALL sp_cotizaciones(
                 'guardar',
                 :nombre,
@@ -87,19 +113,43 @@
             $stmt->closeCursor();

             $row = $db->query("SELECT @nuevo_id AS nuevo_id")->fetch(PDO::FETCH_ASSOC);
+            if ($claveEnvio !== '') {
+                if ((int)$row['nuevo_id'] > 0) EnvioUnico::anotar($db, $claveEnvio, (int)$row['nuevo_id']);
+                else $db->prepare("DELETE FROM envios_unicos WHERE clave = ? AND id_registro IS NULL")->execute([$claveEnvio]);
+            }
+            if ($db->inTransaction()) $db->commit();

             echo json_encode([
                 "status"   => "success",
                 "message"  => "Cotización guardada correctamente",
                 "nuevo_id" => (int) $row['nuevo_id']
             ]);
+        } catch (DomainException $e) {
+            // Algo que la persona puede resolver: se muestra tal cual.
+            if ($db->inTransaction()) $db->rollBack();
+            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
         } catch (Exception $e) {
+            if (isset($db) && $db->inTransaction()) $db->rollBack();
+            // Por si el procedimiento confirmó la clave a medias: no quedó guardada y se puede reintentar.
+            if (!empty($claveEnvio)) {
+                try {
+                    $db->prepare("DELETE FROM envios_unicos WHERE clave = ? AND id_registro IS NULL")->execute([$claveEnvio]);
+                } catch (Throwable $sinTabla) {
+                }
+            }
             echo json_encode(["status" => "error", "message" => "Error al guardar: " . $e->getMessage()]);
         }

         exit();
     break;

+    case 'getEnvioUnico':
+        // Solo lee: dice si la protección contra duplicados quedó instalada.
+        $db = (new Conexion())->getConnection();
+        echo json_encode(["status" => "success", "activo" => class_exists('EnvioUnico', false) && EnvioUnico::disponible($db)]);
+        exit();
+    break;
+
     // ── Eliminar cotización ───────────────────────────────────────────────────
     case 'eliminar':
         $id = $_POST['id'] ?? null;
```
