<?php
/**
 * Guardados que no se duplican.
 *
 * La app genera una clave al abrir un formulario y la manda en `clave_envio`. La clave se
 * aparta dentro de la misma transacción que guarda el registro: se quedan los dos o ninguno.
 *
 * Es opcional a propósito. Sin clave (versiones anteriores, app móvil) o sin la tabla del
 * SQL 041, quien lo usa guarda igual que siempre.
 */
class EnvioUnico
{
    const NUEVO = 'nuevo';
    const REPETIDO = 'repetido';
    const DISTINTO = 'distinto';
    const SIN_CONTROL = 'sin_control';

    /** La clave que mandó la app, o '' si no mandó una utilizable. */
    public static function clave(): string
    {
        $clave = $_POST['clave_envio'] ?? '';
        return is_string($clave) && preg_match('/^[A-Za-z0-9-]{8,64}$/D', $clave) ? $clave : '';
    }

    /** Un resumen de los campos y de los archivos: cambia si cambia cualquiera de ellos. */
    public static function huella(array $campos): string
    {
        $archivos = [];
        foreach ($_FILES as $nombre => $archivo) {
            foreach ((array)$archivo['tmp_name'] as $i => $temporal) {
                $original = ((array)$archivo['name'])[$i] ?? '';
                $archivos[] = [$nombre, bin2hex((string)$original), is_file($temporal) ? hash_file('sha256', $temporal) : ''];
            }
        }
        return hash('sha256', serialize([$campos, $archivos]));
    }

    /**
     * Aparta la clave. Se llama con la transacción abierta y antes de guardar nada.
     *
     * Si otra petición con la misma clave sigue en curso, la base espera a que termine.
     *
     * @return array{estado: string, id: int|null}
     */
    public static function apartar(PDO $db, string $clave, string $operacion, string $huella): array
    {
        if ($clave === '') return ['estado' => self::SIN_CONTROL, 'id' => null];

        try {
            $db->prepare("INSERT INTO envios_unicos (clave, operacion, huella, creado_en) VALUES (?, ?, ?, ?)")
               ->execute([$clave, $operacion, $huella, gmdate('Y-m-d H:i:s')]);
            return ['estado' => self::NUEVO, 'id' => null];
        } catch (PDOException $e) {
            $codigo = (int)($e->errorInfo[1] ?? 0);

            // 1205: el primer intento no ha terminado. 1213: la base canceló la transacción.
            if ($codigo === 1205 || $codigo === 1213) {
                throw new DomainException('El primer intento todavía se está guardando. Espera un momento y vuelve a guardar.');
            }
            if ($codigo !== 1062) {
                error_log('envio_unico: ' . $e->getMessage());
                return ['estado' => self::SIN_CONTROL, 'id' => null];
            }
        }

        $stmt = $db->prepare("SELECT operacion, huella, id_registro FROM envios_unicos WHERE clave = ?");
        $stmt->execute([$clave]);
        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$fila || $fila['id_registro'] === null) {
            throw new DomainException('El primer intento todavía se está guardando. Espera un momento y vuelve a guardar.');
        }

        $igual = $fila['operacion'] === $operacion && hash_equals($fila['huella'], $huella);
        return ['estado' => $igual ? self::REPETIDO : self::DISTINTO, 'id' => (int)$fila['id_registro']];
    }

    /** Anota qué registro se creó. Va antes del commit. */
    public static function anotar(PDO $db, string $clave, int $id): void
    {
        $db->prepare("UPDATE envios_unicos SET id_registro = ? WHERE clave = ?")->execute([$id, $clave]);
    }

    /** Si la tabla del SQL 041 ya está. Solo lee. */
    public static function disponible(PDO $db): bool
    {
        try {
            $db->query("SELECT clave FROM envios_unicos LIMIT 1")->closeCursor();
            return true;
        } catch (PDOException $e) {
            return false;
        }
    }
}
