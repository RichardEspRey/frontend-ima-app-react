<?php

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");
// Manejo de preflight request (CORS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}
// --- DEBUG: loguear headers para diagnosticar problema con Izzi ---
//file_put_contents(__DIR__ . '/debug_headers.log', date('Y-m-d H:i:s') . ' | ' //. json_encode(getallheaders()) . "\n", FILE_APPEND);

include_once 'conexion.php';
$option = $_REQUEST['op'] ?? '';


//OPCION A LA QUE ENTRA UNA VEZ QUE SE MANDA UN REGISTRO DE USUARIO
switch ($option) {
    case 'login':
        header("Content-Type: application/json"); // Forzar respuesta en JSON

        $email = $_POST['usermail'] ?? '';
        $password = $_POST['password'] ?? '';

        // Crear una nueva instancia de la clase Conexion
        $database = new Conexion();
        $db = $database->getConnection();

        // Preparar la consulta
        $query = "SELECT id,name,email,pass, type FROM users WHERE email = :correo AND pass = :password";
        $stmt = $db->prepare($query);

        $stmt->bindParam(':correo', $email);
        $stmt->bindParam(':password', $password);

        // Ejecutar la consulta
        if ($stmt->execute()) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($row) {
                // Usuario encontrado
                echo json_encode([
                    "status" => "success",
                    "message" => "Inicio de sesión exitoso",
                    "user" => $row
                ]);
            } else {
                // Usuario no encontrado
                echo json_encode([
                    "status" => "error",
                    "message" => "Usuario o contraseña incorrectos"
                ]);
            }
        } else {
            // Error en la ejecución de la consulta
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener el usuario"
            ]);
        }

        exit(); // Importante para evitar que el servidor envíe contenido extra
    break;

    case 'new_login':
        header("Content-Type: application/json"); // Forzar respuesta en JSON

        $user = $_POST['usermail'] ?? '';
        $password = $_POST['password'] ?? '';

        // Crear una nueva instancia de la clase Conexion
        $database = new Conexion();
        $db = $database->getConnection();

        // Preparar la consulta
        $query = "SELECT id,name,user,pass, type, active FROM Users_credentials WHERE user = :user AND pass = :password";
        $stmt = $db->prepare($query);

        $stmt->bindParam(':user', $user);
        $stmt->bindParam(':password', $password);

        // Ejecutar la consulta
        if ($stmt->execute()) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($row && $row['active'] !== null && (int)$row['active'] === 0) {
                // Cuenta dada de baja (2026-12-15): la contraseña es correcta pero ya no puede entrar
                echo json_encode([
                    "status" => "error",
                    "code" => "cuenta_dada_de_baja",
                    "message" => "Tu cuenta está dada de baja. Si crees que es un error, habla con un administrador."
                ]);
            } elseif ($row) {
                // Usuario encontrado
                echo json_encode([
                    "status" => "success",
                    "message" => "Inicio de sesión exitoso",
                    "user" => $row
                ]);
            } else {
                // Usuario no encontrado
                echo json_encode([
                    "status" => "error",
                    "message" => "Usuario o contraseña incorrectos"
                ]);
            }
        } else {
            // Error en la ejecución de la consulta
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener el usuario"
            ]);
        }

        exit(); // Importante para evitar que el servidor envíe contenido extra
    break;

    case 'login_operadores':
        header("Content-Type: application/json"); // Forzar respuesta en JSON

        $user = $_POST['usermail'] ?? '';
        $password = $_POST['password'] ?? '';

        // Crear una nueva instancia de la clase Conexion
        $database = new Conexion();
        $db = $database->getConnection();

        // Preparar la consulta
        $query = "SELECT id, driver_id, name, user, pass, type FROM Users_credentials WHERE user = :user AND pass = :password AND active = 1";
        $stmt = $db->prepare($query);

        $stmt->bindParam(':user', $user);
        $stmt->bindParam(':password', $password);

        // Ejecutar la consulta
        if ($stmt->execute()) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($row) {
                // Usuario encontrado
                echo json_encode([
                    "status" => "success",
                    "message" => "Inicio de sesión exitoso",
                    "user" => $row
                ]);
            } else {
                // Usuario no encontrado
                echo json_encode([
                    "status" => "error",
                    "message" => "Usuario o contraseña incorrectos"
                ]);
            }
        } else {
            // Error en la ejecución de la consulta
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener el usuario"
            ]);
        }

        exit(); // Importante para evitar que el servidor envíe contenido extra
    break;

    case 'save_push_token':

        $id = $_POST['id'] ?? '';
        $push_token = $_POST['push_token'] ?? '';

        // Crear una nueva instancia de la clase Conexion
        $database = new Conexion();
        $db = $database->getConnection();

        // Preparar la consulta
        $query = "UPDATE Users_credentials set push_token = :push_token where id = :id  ";
        $stmt = $db->prepare($query);

        $stmt->bindParam(':id', $id);
        $stmt->bindParam(':push_token', $push_token);


        // Ejecutar la consulta
        if ($stmt->execute()) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($row) {
                // Usuario encontrado
                echo json_encode([
                    "status" => "success",
                    "message" => "token guardado",
                    "user" => $row
                ]);
            } else {
                // Usuario no encontrado
                echo json_encode([
                    "status" => "error",
                    "message" => "Usuario o contraseña incorrectos"
                ]);
            }
        } else {
            // Error en la ejecución de la consulta
            echo json_encode([
                "status" => "error",
                "message" => "Error al obtener el usuario"
            ]);
        }

        exit(); // Importante para evitar que el servidor envíe contenido extra
    break;

  }

?>
