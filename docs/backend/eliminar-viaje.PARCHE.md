# Eliminar un viaje: revisar antes de borrar archivos

Entregado el 2026-12-28 en `../subir-relaciones-base-2026-12-28/`. `delete_trip` borraba los archivos antes de
eliminar el viaje; si la base lo rechazaba, el viaje quedaba sin documentos. Ahora avisa si tiene pagos, diesel o
gastos, y borra los archivos al final. El archivo entregado va en ASCII; aquí se muestra solo el cambio de lógica.

```php
    case 'delete_trip':
        header("Content-Type: application/json");
        try {
            $trip_id = isset($_POST['trip_id']) ? (int)$_POST['trip_id'] : 0;
            if (!$trip_id) {
                echo json_encode(["status" => "error", "message" => "Falta trip_id."]);
                exit();
            }

            $database = new Conexion();
            $db = $database->getConnection();

            // -- 1. Verificar que el viaje existe --------------------------
            $stmt = $db->prepare("SELECT trip_id, trip_number FROM trips WHERE trip_id = :trip_id");
            $stmt->bindParam(':trip_id', $trip_id, PDO::PARAM_INT);
            $stmt->execute();
            $trip = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$trip) {
                echo json_encode(["status" => "error", "message" => "Viaje no encontrado."]);
                exit();
            }

            // Con dinero registrado no se elimina. Se avisa antes de tocar nada.
            $motivos = [];
            foreach (['trip_payments' => 'pagos al operador', 'diesel' => 'cargas de diesel', 'gastos_viaje' => 'gastos de viaje'] as $tabla => $que) {
                $stmt = $db->prepare("SELECT 1 FROM {$tabla} WHERE trip_id = ? LIMIT 1");
                $stmt->execute([$trip_id]);
                if ($stmt->fetchColumn()) $motivos[] = $que;
            }
            if ($motivos) {
                echo json_encode(["status" => "error", "message" => "El viaje {$trip['trip_number']} no se puede eliminar porque tiene " . implode(', ', $motivos) . "."]);
                exit();
            }

            $db->beginTransaction();

            // -- 2. Obtener todas las etapas del viaje ---------------------
            $stmt = $db->prepare("SELECT trip_stage_id FROM trip_stages WHERE trip_id = :trip_id");
            $stmt->bindParam(':trip_id', $trip_id, PDO::PARAM_INT);
            $stmt->execute();
            $stages = $stmt->fetchAll(PDO::FETCH_COLUMN); // array de trip_stage_id

            $deletedFiles   = [];
            $failedFiles    = [];
            $deletedDocIds  = [];

            if (!empty($stages)) {
                $stagePlaceholders = implode(',', array_fill(0, count($stages), '?'));

                // -- 3. Obtener document_ids ligados a esas etapas ---------
                $stmt = $db->prepare("
                    SELECT tdr.document_id, d.path_servidor_real
                    FROM trip_document_relationship tdr
                    JOIN documents d ON d.document_id = tdr.document_id
                    WHERE tdr.trip_stage_id IN ($stagePlaceholders)
                ");
                $stmt->execute($stages);
                $docs = $stmt->fetchAll(PDO::FETCH_ASSOC);

                // -- 4. Los archivos se borran al final, cuando el viaje ya se elimino
                foreach ($docs as $doc) $deletedDocIds[] = $doc['document_id'];

                // -- 5. Borrar trip_document_relationship ------------------
                $stmt = $db->prepare("
                    DELETE FROM trip_document_relationship
                    WHERE trip_stage_id IN ($stagePlaceholders)
                ");
                $stmt->execute($stages);

                // -- 6. Borrar documents -----------------------------------
                if (!empty($deletedDocIds)) {
                    $docPlaceholders = implode(',', array_fill(0, count($deletedDocIds), '?'));
                    $stmt = $db->prepare("DELETE FROM documents WHERE document_id IN ($docPlaceholders)");
                    $stmt->execute($deletedDocIds);
                }

                // -- 7. Borrar trip_stages ---------------------------------
                $stmt = $db->prepare("DELETE FROM trip_stages WHERE trip_id = :trip_id");
                $stmt->bindParam(':trip_id', $trip_id, PDO::PARAM_INT);
                $stmt->execute();
            }

            // -- 8. Borrar el viaje ----------------------------------------
            $stmt = $db->prepare("DELETE FROM trips WHERE trip_id = :trip_id");
            $stmt->bindParam(':trip_id', $trip_id, PDO::PARAM_INT);
            $stmt->execute();

            $db->commit();

            foreach ($docs ?? [] as $doc) {
                $relPath = $doc['path_servidor_real'] ?? '';
                if (!$relPath) continue;
                $absPath = __DIR__ . '/' . ltrim($relPath, '/');
                if (!is_file($absPath)) continue;
                if (@unlink($absPath)) $deletedFiles[] = $relPath;
                else $failedFiles[] = $relPath;
            }

            echo json_encode([
                "status"       => "success",
                "message"      => "Viaje {$trip['trip_number']} eliminado correctamente.",
                "trip_id"      => $trip_id,
                "stages"       => count($stages),
                "documents"    => count($deletedDocIds),
                "filesDeleted" => $deletedFiles,
                "filesFailed"  => $failedFiles,  // archivos que no se pudieron borrar del servidor
            ]);

        } catch (Exception $e) {
            if (isset($db) && $db->inTransaction()) $db->rollBack();
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        exit();
    break;
```
